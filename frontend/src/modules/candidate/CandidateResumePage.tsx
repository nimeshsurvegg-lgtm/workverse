import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, FileText, Loader2, Star, Trash2, UploadCloud } from 'lucide-react';
import { apiRequest, getToken } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface ResumeItem {
  id: string;
  title: string;
  fileName: string;
  sizeBytes: number;
  version: number;
  isPrimary: boolean;
  visibility: string;
  createdAt: string;
}

export function CandidateResumePage() {
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [links, setLinks] = useState({ portfolioUrl: '', githubUrl: '', linkedinUrl: '' });
  const [title, setTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{ resumes: ResumeItem[]; links: { portfolioUrl?: string; githubUrl?: string; linkedinUrl?: string } }>('/candidate/resumes')
      .then((res) => {
        setResumes(res.resumes || []);
        setLinks({
          portfolioUrl: res.links?.portfolioUrl || '',
          githubUrl: res.links?.githubUrl || '',
          linkedinUrl: res.links?.linkedinUrl || '',
        });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const uploadPdf = async (file: File) => {
    setError('');
    setMsg('');
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF files are accepted.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Maximum PDF size is 10 MB.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (title.trim()) fd.append('title', title.trim());
      await apiRequest('/candidate/resumes', { method: 'POST', body: fd });
      setTitle('');
      setMsg('Resume uploaded securely to private storage.');
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (resume: ResumeItem) => {
    const token = getToken();
    const res = await fetch(`/api/candidate/resumes/${resume.id}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (!res.ok) {
      setError('Unable to download resume right now.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = resume.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Resume &amp; Portfolio</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Your professional documents
        </h1>
        <p className="mt-1 text-sm text-navy-700">
          PDFs are validated by file signature (`%PDF-`) and stored outside public directories.
          Nothing is shared automatically without consent.
        </p>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      {/* Upload Dropzone */}
      <Card
        className={`border-2 border-dashed p-8 text-center transition-all ${dragOver ? 'border-cobalt bg-blue-50' : 'border-ink bg-cream-50'}`}
        onDragOver={(e: React.DragEvent) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e: React.DragEvent) => {
          e.preventDefault();
          setDragOver(false);
          const f = e.dataTransfer.files?.[0];
          if (f) uploadPdf(f);
        }}
      >
        <UploadCloud className="mx-auto h-10 w-10 text-cobalt" />
        <h2 className="mt-2 font-display text-xl font-extrabold text-ink">Upload your resume (PDF)</h2>
        <p className="mt-1 text-xs text-slate-600">Drag &amp; drop a PDF here (max 10 MB) or browse from your device.</p>
        <div className="mx-auto mt-4 flex max-w-md flex-wrap items-center justify-center gap-2">
          <Input
            placeholder="Optional label (e.g. Backend Resume)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="max-w-[240px]"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-ink bg-sticky px-4 py-2 text-xs font-extrabold text-ink shadow-brutal-sm hover:brightness-95">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            {uploading ? 'Uploading...' : 'Choose PDF'}
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadPdf(f);
              }}
            />
          </label>
        </div>
      </Card>

      {/* Resume Library */}
      <Card className="space-y-3 p-6">
        <h2 className="font-display text-lg font-extrabold text-ink">Resume Library ({resumes.length})</h2>
        {loading ? (
          <p className="text-xs text-slate-500">Loading documents...</p>
        ) : resumes.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink/25 bg-cream-50 p-5 text-center text-xs text-slate-600">
            No resumes uploaded yet. Upload your first PDF above.
          </p>
        ) : (
          <div className="space-y-2.5">
            {resumes.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink/20 bg-cream-50 p-4 text-xs">
                <div>
                  <p className="flex items-center gap-2 font-display text-sm font-extrabold text-ink">
                    {r.title} <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold">v{r.version}</span>
                    {r.isPrimary && <span className="inline-flex items-center gap-1 rounded-full border border-ink bg-sticky px-2 py-0.5 text-[10px] font-extrabold"><Star className="h-3 w-3" /> Primary</span>}
                  </p>
                  <p className="text-slate-600">
                    {r.fileName} · {(r.sizeBytes / 1024).toFixed(0)} KB · {new Date(r.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!r.isPrimary && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        await apiRequest(`/candidate/resumes/${r.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ isPrimary: true }),
                        });
                        load();
                      }}
                    >
                      Set Primary
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => handleDownload(r)}>
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      await apiRequest(`/candidate/resumes/${r.id}`, { method: 'DELETE' });
                      setMsg('Resume deleted securely.');
                      load();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Portfolio Links */}
      <Card className="p-6">
        <h2 className="font-display text-lg font-extrabold text-ink">Portfolio &amp; Professional Links</h2>
        <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
          {[
            { label: 'GitHub', url: links.githubUrl },
            { label: 'LinkedIn', url: links.linkedinUrl },
            { label: 'Portfolio', url: links.portfolioUrl },
          ].map((l) => (
            <div key={l.label} className="rounded-xl border border-ink/20 bg-cream-50 p-3">
              <p className="font-bold text-slate-500">{l.label}</p>
              {l.url ? (
                <a href={l.url} target="_blank" rel="noreferrer" className="mt-0.5 block truncate font-extrabold text-cobalt hover:underline">
                  {l.url}
                </a>
              ) : (
                <p className="mt-0.5 text-slate-400">Not added (edit in Profile)</p>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
