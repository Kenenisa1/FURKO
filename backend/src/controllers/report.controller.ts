
import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import pool from '../config/db';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

let supportersSchemaReady = false;

export async function ensureReportSupportersSchema(queryable: { query: (sql: string) => Promise<any> }): Promise<void> {
  if (supportersSchemaReady) return;
  await queryable.query(`
    ALTER TABLE reports ADD COLUMN IF NOT EXISTS report_count INTEGER NOT NULL DEFAULT 1;
    CREATE TABLE IF NOT EXISTS report_supporters (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      citizen_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      note TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (report_id, citizen_id)
    );
    CREATE INDEX IF NOT EXISTS idx_report_supporters_report ON report_supporters(report_id);
    CREATE INDEX IF NOT EXISTS idx_report_supporters_citizen ON report_supporters(citizen_id);
  `);
  supportersSchemaReady = true;
}

export const ReportController = {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    const {
      category_id,
      title,
      description,
      latitude,
      longitude,
      address_text,
      landmark,
      urgency,
      sub_issue,
      photo_url,
      allow_duplicate,
    } = req.body;
    const citizenId = req.user?.userId;

    if (!citizenId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    if (
      !category_id ||
      latitude === undefined || longitude === undefined ||
      !Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude)) ||
      Number(latitude) < -90 || Number(latitude) > 90 ||
      Number(longitude) < -180 || Number(longitude) > 180
    ) {
      res.status(400).json({ error: 'Invalid category or location.' });
      return;
    }
    // title and description are optional — will be auto-generated from category if missing
    const providedTitle = typeof title === 'string' && title.trim() ? title.trim() : null;
    const providedDescription = typeof description === 'string' && description.trim() ? description.trim() : null;

    const client = await pool.connect();

    try {
      await ensureReportSupportersSchema(client);
      await client.query('BEGIN');

      // 1. Resolve category flexibly (by UUID, slug, name, or keyword)
      let resolvedCategoryId: string | null = null;
      let categoryName = 'Civic Issue';
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(category_id));

      if (isUuid) {
        const catRes = await client.query('SELECT id, name FROM categories WHERE id = $1 AND is_active = TRUE', [category_id]);
        if (catRes.rowCount && catRes.rowCount > 0) {
          resolvedCategoryId = catRes.rows[0].id;
          categoryName = catRes.rows[0].name;
        }
      }

      if (!resolvedCategoryId) {
        const slugKeyword = String(category_id).toLowerCase().replace(/^cat-/, '').replace(/-\d+$/, '');
        const catRes = await client.query(
          `SELECT id, name FROM categories 
           WHERE is_active = TRUE 
             AND (slug ILIKE $1 OR name ILIKE $1 OR slug ILIKE $2 OR name ILIKE $2)
           ORDER BY created_at ASC
           LIMIT 1`,
          [String(category_id), `%${slugKeyword}%`]
        );
        if (catRes.rowCount && catRes.rowCount > 0) {
          resolvedCategoryId = catRes.rows[0].id;
          categoryName = catRes.rows[0].name;
        }
      }

      if (!resolvedCategoryId) {
        const fallbackCat = await client.query('SELECT id, name FROM categories WHERE is_active = TRUE LIMIT 1');
        if (fallbackCat.rowCount && fallbackCat.rowCount > 0) {
          resolvedCategoryId = fallbackCat.rows[0].id;
          categoryName = fallbackCat.rows[0].name;
        } else {
          await client.query('ROLLBACK');
          res.status(400).json({ error: 'No active category found.' });
          return;
        }
      }

      // 1b. Idempotency & Duplicate Prevention
      const cleanTitle = (providedTitle || `${categoryName} Issue`).slice(0, 200);
      const cleanDescription = providedDescription || `${categoryName} issue reported via FURKO.`;
      const recentSameCitizen = await client.query(
        `SELECT r.*, c.name AS category_name, l.latitude, l.longitude, l.address_text, l.landmark
         FROM reports r
         LEFT JOIN categories c ON c.id = r.category_id
         LEFT JOIN locations l ON l.id = r.location_id
         WHERE r.citizen_id = $1
           AND r.category_id = $2
           AND LOWER(TRIM(r.title)) = LOWER($3)
           AND COALESCE(r.description, '') = $4
           AND r.submitted_at > NOW() - INTERVAL '2 minutes'
         ORDER BY r.submitted_at DESC
         LIMIT 1`,
        [citizenId, resolvedCategoryId, cleanTitle, cleanDescription]
      );

      if (recentSameCitizen.rowCount && recentSameCitizen.rowCount > 0) {
        await client.query('ROLLBACK');
        const existing = recentSameCitizen.rows[0];
        res.status(200).json({
          success: true,
          duplicate_prevented: true,
          message: 'Report already submitted.',
          report: existing,
          data: existing,
        });
        return;
      }

      if (!allow_duplicate) {
        const nearbyDuplicate = await client.query(
          `SELECT r.id, r.tracking_number, r.citizen_id, r.title, r.description, r.status, r.priority, r.urgency,
                  r.photo_url, r.submitted_at, COALESCE(r.report_count, 1)::int AS report_count,
                  c.name AS category_name,
                  i.name AS institution_name,
                  l.latitude, l.longitude, l.address_text, l.landmark,
                  ROUND(ST_Distance(
                    l.geom::geography,
                    ST_SetSRID(ST_MakePoint($2::double precision, $1::double precision), 4326)::geography
                  ))::int AS distance_meters
           FROM reports r
           JOIN locations l ON l.id = r.location_id
           LEFT JOIN categories c ON c.id = r.category_id
           LEFT JOIN institutions i ON i.id = r.current_institution_id
           WHERE r.category_id = $3
             AND r.status NOT IN ('resolved', 'rejected')
             AND r.submitted_at > NOW() - INTERVAL '7 days'
             AND ST_DWithin(
               l.geom::geography,
               ST_SetSRID(ST_MakePoint($2::double precision, $1::double precision), 4326)::geography,
               50
             )
           ORDER BY distance_meters ASC
           LIMIT 1`,
          [Number(latitude), Number(longitude), resolvedCategoryId]
        );

        if (nearbyDuplicate.rowCount && nearbyDuplicate.rowCount > 0) {
          const dup = nearbyDuplicate.rows[0];
          const validSupporterPhoto =
            typeof photo_url === 'string' &&
            (photo_url.startsWith('https://') || photo_url.startsWith('http://') || photo_url.startsWith('/uploads/'))
              ? photo_url.trim()
              : null;

          let updatedCount = Number(dup.report_count || 1);
          let alreadyReportedByYou = dup.citizen_id === citizenId;

          if (!alreadyReportedByYou) {
            const insertSupporter = await client.query(
              `INSERT INTO report_supporters (report_id, citizen_id, note)
               VALUES ($1, $2, $3)
               ON CONFLICT (report_id, citizen_id) DO NOTHING
               RETURNING id`,
              [dup.id, citizenId, providedDescription]
            );

            if (insertSupporter.rowCount && insertSupporter.rowCount > 0) {
              const updatedRes = await client.query(
                `UPDATE reports
                 SET report_count = COALESCE(report_count, 1) + 1,
                     priority = CASE
                       WHEN COALESCE(report_count, 1) + 1 >= 3 AND priority = 'medium' THEN 'high'
                       ELSE priority
                     END,
                     updated_at = NOW()
                 WHERE id = $1
                 RETURNING report_count`,
                [dup.id]
              );
              updatedCount = Number(updatedRes.rows[0]?.report_count || updatedCount + 1);

              await client.query(
                `INSERT INTO status_history (report_id, changed_by_user_id, previous_status, new_status, comment)
                 VALUES ($1, $2, $3, $3, $4)`,
                [
                  dup.id,
                  citizenId,
                  dup.status,
                  `Another citizen reported this same issue (${updatedCount} citizens total).`,
                ]
              );

              if (validSupporterPhoto) {
                await client.query(
                  `INSERT INTO attachments (report_id, uploaded_by_user_id, file_name, file_url, file_type)
                   VALUES ($1, $2, 'supporter_evidence.jpg', $3, 'evidence')`,
                  [dup.id, citizenId, validSupporterPhoto]
                );
              }
            } else {
              alreadyReportedByYou = true;
            }
          }

          await client.query('COMMIT');

          const mergedReport = {
            ...dup,
            report_count: updatedCount,
            merged_into_existing: true,
            already_reported_by_you: alreadyReportedByYou,
          };

          res.status(200).json({
            success: true,
            merged_into_existing: true,
            already_reported_by_you: alreadyReportedByYou,
            message: alreadyReportedByYou
              ? `You already reported this issue (${updatedCount} ${updatedCount === 1 ? 'person' : 'people'} reported).`
              : `Added to existing report ${dup.tracking_number}. ${updatedCount} people have reported this issue.`,
            report: mergedReport,
            data: mergedReport,
          });
          return;
        }
      }

      // 2. Insert location with PostGIS geometry
      const location = await client.query(
        `INSERT INTO locations (latitude, longitude, geom, address_text, landmark)
         VALUES ($1::numeric, $2::numeric, ST_SetSRID(ST_MakePoint($2::double precision, $1::double precision), 4326), $3, $4)
         RETURNING id, latitude, longitude, address_text, landmark`,
        [Number(latitude), Number(longitude), address_text || null, landmark || null]
      );

      // 3. Automated Routing to Target Institution
      let targetInstitutionId: string | null = null;
      let targetInstitutionName = 'Municipal Dispatch Desk';

      const spatialRule = await client.query(
        `SELECT r.target_institution_id, i.name AS institution_name
         FROM routing_rules r
         JOIN institutions i ON i.id = r.target_institution_id
         WHERE r.category_id = $1
           AND r.is_active = TRUE
           AND i.is_active = TRUE
           AND (r.location_bounds IS NULL OR ST_Contains(r.location_bounds, ST_SetSRID(ST_MakePoint($3::double precision, $2::double precision), 4326)))
         ORDER BY r.priority_weight DESC
         LIMIT 1`,
        [resolvedCategoryId, Number(latitude), Number(longitude)]
      );

      if (spatialRule.rowCount && spatialRule.rowCount > 0) {
        targetInstitutionId = spatialRule.rows[0].target_institution_id;
        targetInstitutionName = spatialRule.rows[0].institution_name;
      } else {
        const fallbackRule = await client.query(
          `SELECT r.target_institution_id, i.name AS institution_name
           FROM routing_rules r
           JOIN institutions i ON i.id = r.target_institution_id
           WHERE r.category_id = $1 AND r.is_active = TRUE AND i.is_active = TRUE
           LIMIT 1`,
          [resolvedCategoryId]
        );
        if (fallbackRule.rowCount && fallbackRule.rowCount > 0) {
          targetInstitutionId = fallbackRule.rows[0].target_institution_id;
          targetInstitutionName = fallbackRule.rows[0].institution_name;
        } else {
          // Direct fallback to institution matching the category
          const defaultInst = await client.query(
            `SELECT id, name FROM institutions
             WHERE is_active = TRUE
               AND (
                 (lower($1) LIKE '%road%' AND code = 'JIMA-ROAD') OR
                 (lower($1) LIKE '%water%' AND code = 'JIMA-WATER') OR
                 (lower($1) LIKE '%waste%' AND code = 'JIMA-WASTE') OR
                 (lower($1) LIKE '%light%' AND code = 'EEU-JIMMA')
               )
             LIMIT 1`,
            [categoryName]
          );
          if (defaultInst.rowCount && defaultInst.rowCount > 0) {
            targetInstitutionId = defaultInst.rows[0].id;
            targetInstitutionName = defaultInst.rows[0].name;
          }
        }
      }

      // 4. Generate Tracking Number & Insert Report
      const trackingNumber = `FRK-${randomUUID().slice(0, 8).toUpperCase()}`;
      const reportPriority = urgency === 'emergency' ? 'urgent' : (urgency === 'high' ? 'high' : 'medium');

      // Only persist valid remote/server URLs (never local phone file:// or content:// URIs)
      const validPhotoUrl =
        typeof photo_url === 'string' &&
        (photo_url.startsWith('https://') || photo_url.startsWith('http://') || photo_url.startsWith('/uploads/'))
          ? photo_url.trim()
          : null;

      const report = await client.query(
        `INSERT INTO reports
           (tracking_number, citizen_id, category_id, location_id, current_institution_id,
            title, description, status, priority, urgency, photo_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'submitted', $8, $9, $10)
         RETURNING id, tracking_number, citizen_id, category_id, location_id, current_institution_id,
                   title, description, status, priority, urgency, photo_url, submitted_at`,
        [
          trackingNumber,
          citizenId,
          resolvedCategoryId,
          location.rows[0].id,
          targetInstitutionId,
          cleanTitle,
          cleanDescription,
          reportPriority,
          urgency || 'medium',
          validPhotoUrl,
        ]
      );

      const createdReport = report.rows[0];

      // 5. Initial Status History Entry
      await client.query(
        `INSERT INTO status_history (report_id, changed_by_user_id, previous_status, new_status, comment)
         VALUES ($1, $2, NULL, 'submitted', 'Report submitted with GPS location and dispatched.')`,
        [createdReport.id, citizenId]
      );

      // 6. Direct Routing Assignment Record
      if (targetInstitutionId) {
        await client.query(
          `INSERT INTO assignments (report_id, to_institution_id, assigned_by_user_id, action_type, justification_notes)
           VALUES ($1, $2, $3, 'direct_routing', 'Directly routed based on category and spatial boundary.')`,
          [createdReport.id, targetInstitutionId, citizenId]
        );
      }

      // 7. Optional Photo / Evidence Attachment
      if (validPhotoUrl) {
        await client.query(
          `INSERT INTO attachments (report_id, uploaded_by_user_id, file_name, file_url, file_type)
           VALUES ($1, $2, 'report_evidence.jpg', $3, 'evidence')`,
          [createdReport.id, citizenId, validPhotoUrl]
        );
      }

      await client.query('COMMIT');

      const fullReport = {
        ...createdReport,
        report_count: Number(createdReport.report_count || 1),
        category_name: categoryName,
        institution_name: targetInstitutionName,
        location: location.rows[0],
        latitude: location.rows[0].latitude,
        longitude: location.rows[0].longitude,
        address_text: location.rows[0].address_text,
        landmark: location.rows[0].landmark,
        photo_url: photo_url || undefined,
      };

      res.status(201).json({
        success: true,
        report: fullReport,
        data: fullReport,
      });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Create report error:', error);
      res.status(500).json({ error: 'Failed to create report.' });
    } finally {
      client.release();
    }
  },
};
