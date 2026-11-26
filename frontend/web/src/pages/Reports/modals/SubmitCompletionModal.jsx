import { useState } from 'react';
import Modal from '../../../components/ui/Modal.jsx';
import { submitCompletion, uploadReportEvidence } from '../../../services/reportService.js';
import { Loader2, SendHorizontal, Upload, X, CheckCircle2 } from 'lucide-react';

export default function SubmitCompletionModal({ isOpen, onClose, report, onSubmitted }) {
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError('');
  }

  function clearFile() {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
  }

  async function handleSubmit() {
    if (!notes.trim()) {
      setError('Please provide completion notes detailing the work performed on-site.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      let uploadedUrl;
      if (selectedFile) {
        const uploaded = await uploadReportEvidence(report.id, selectedFile, 'resolution_proof');
        uploadedUrl = uploaded?.file_url;
      }

      await submitCompletion(report.id, {
        notes: notes.trim(),
        proofUrl: uploadedUrl,
      });
      clearFile();
      setNotes('');
      onSubmitted();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!report) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Submit Work for Completion Review"
      maxWidth="max-w-lg"
    >
      <div className="bg-[#f5f9f6] rounded-xl p-4 mb-4 border border-[#1a6b3c]/15">
        <p className="text-xs text-gray-500">Report</p>
        <p className="font-semibold text-gray-900">{report.title}</p>
        <p className="font-mono text-xs text-[#1a6b3c] mt-0.5">{report.tracking_number || report.id}</p>
      </div>

      <p className="text-xs text-gray-600 mb-4">
        As the assigned staff operative, submit your field resolution notes and photographic proof.
        An Institution Super Admin will review your submission before closure.
      </p>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Work Performed & Resolution Notes <span className="text-red-500">*</span>
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="Describe what repairs or civic actions were conducted (e.g. Asphalting completed, 4m trench refilled and paved)..."
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Resolution Proof Photo (Uploads to Cloudinary)
          </label>

          {previewUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
              <img src={previewUrl} alt="Resolution proof preview" className="w-full h-44 object-cover" />
              <div className="px-3 py-2 bg-white border-t border-gray-100 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-emerald-700 font-medium truncate">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {selectedFile?.name}
                </span>
                <button
                  type="button"
                  onClick={clearFile}
                  className="text-red-600 hover:text-red-700 font-medium flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50/70 hover:bg-gray-100/70 hover:border-[#1a6b3c]/50 transition-colors">
              <Upload className="w-6 h-6 text-[#1a6b3c] mb-1.5" />
              <span className="text-xs font-semibold text-gray-700">Click to select proof image</span>
              <span className="text-[11px] text-gray-400 mt-0.5">JPG, PNG, WEBP up to 10MB</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          )}
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">
            {error}
          </p>
        )}
      </div>

      <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-gray-100">
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={loading || !notes.trim()}
          className="px-5 py-2 rounded-lg bg-[#1a6b3c] hover:bg-[#145230] text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-2 shadow-sm"
        >
          {loading && <Loader2 className="animate-spin w-4 h-4" />}
          <SendHorizontal className="w-4 h-4" />
          Submit for Review
        </button>
      </div>
    </Modal>
  );
}
