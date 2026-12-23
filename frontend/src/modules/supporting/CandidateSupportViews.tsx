import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Eye, FileText, MapPin } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { SupportingShell } from './SupportingShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

// Public Profile Preview
export function CandidateProfilePreviewPage() {
  const [mode, setMode] = useState<'PUBLIC' | 'RECRUITER' | 'OWNER'>('RECRUITER');
  const [profile, setProfile] = useState<{
    headline?: string;
    bio?: string;
    preferredLocation?: string;
    yearsExperience?: number;
    visibility?: string;
    expectedSalaryMin?: number;
    expectedSalaryMax?: number;
    user?: { fullName: string; email: string };
    skills?: Array<{ skill: { name: string }; level: string }>;
  } | null>(null);

  useEffect(() => {
    apiRequest<{ profile: typeof profile }>('/candidate/profile')
      .then((r) => setProfile(r.profile))
      .catch(() => {});
  }, []);

  return (
    <SupportingShell
      screen="66"
      moduleLabel="Candidate"
      backTo="/candidate/profile"
      backLabel="Back to Profile Editor"
      title="Public Profile Preview"
      subtitle="Inspect how your profile appears under different viewer permissions."
      actions={
        <div className="flex gap-1.5">
          {(['PUBLIC', 'RECRUITER', 'OWNER'] as const).map((m) => (
            <Button key={m} size="sm" variant={mode === m ? 'navy' : 'outline'} onClick={() => setMode(m)}>
              <Eye className="h-3.5 w-3.5" /> {m}
            </Button>
          ))}
        </div>
      }
    >
      {!profile ? (
        <Card className="border-2 border-navy-900 bg-white p-8 text-center text-sm text-slate-500">
          Loading profile preview…
        </Card>
      ) : (
        <Card className="border-2 border-navy-900 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-navy-900">
                {profile.user?.fullName || 'Candidate Profile'}
              </h2>
              <p className="mt-1 text-sm font-semibold text-cobalt-700">{profile.headline || 'Professional Headline'}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5" /> {profile.preferredLocation || 'Mumbai'} · {profile.yearsExperience || 0} yrs experience
              </p>
            </div>
            <Badge variant={profile.visibility === 'PRIVATE' ? 'destructive' : 'success'}>
              Visibility: {profile.visibility || 'PUBLIC'}
            </Badge>
          </div>
          <p className="mt-4 text-sm text-slate-700">{profile.bio || 'No summary added yet.'}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(profile.skills || []).map((s) => (
              <Badge key={s.skill.name} variant="outline">{s.skill.name} · {s.level}</Badge>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-navy-900/15 bg-cream-50 p-4 text-xs">
            <p className="font-bold text-navy-900">Contact &amp; Compensation ({mode} view)</p>
            <p className="mt-1 text-slate-600">
              Email: {mode === 'OWNER' ? profile.user?.email : 'Hidden by privacy policy'} ·
              Expected CTC: {mode === 'PUBLIC'
                ? 'Visible to verified companies'
                : `₹${(profile.expectedSalaryMin || 0).toLocaleString('en-IN')}–₹${(profile.expectedSalaryMax || 0).toLocaleString('en-IN')} /yr`}
            </p>
          </div>
        </Card>
      )}
    </SupportingShell>
  );
}

// Resume Preview
export function CandidateResumePreviewPage() {
  const [resumes, setResumes] = useState<Array<{ id: string; title: string; fileName: string; version: number; visibility: string; sizeBytes: number; createdAt: string }>>([]);

  useEffect(() => {
    apiRequest<{ resumes: typeof resumes }>('/candidate/resumes')
      .then((r) => setResumes(r.resumes || []))
      .catch(() => {});
  }, []);

  return (
    <SupportingShell
      screen="67"
      moduleLabel="Candidate"
      backTo="/candidate/resume"
      backLabel="Back to Resume Manager"
      title="Resume Preview"
      subtitle="Protected document viewer enforcing candidate-controlled visibility."
    >
      {resumes.length === 0 ? (
        <Card className="border-2 border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No resume uploaded yet. Add one in your Resume Manager to preview it here.
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="border-2 border-navy-900 bg-cream-50 p-8 text-center lg:col-span-2">
            <FileText className="mx-auto h-12 w-12 text-cobalt-700" />
            <p className="mt-3 font-display text-lg font-bold text-navy-900">{resumes[0].fileName}</p>
            <p className="mt-1 text-xs text-slate-600">
              Secure private preview requires signed object storage URLs in production (S3).
            </p>
          </Card>
          <Card className="border-2 border-navy-900 bg-white p-5 text-xs space-y-2">
            <h2 className="font-display text-base font-bold text-navy-900">Document Metadata</h2>
            <p><strong>Title:</strong> {resumes[0].title}</p>
            <p><strong>Version:</strong> v{resumes[0].version}</p>
            <p><strong>Size:</strong> {Math.max(1, Math.round(resumes[0].sizeBytes / 1024))} KB</p>
            <p><strong>Visibility:</strong> <Badge variant="outline">{resumes[0].visibility}</Badge></p>
            <p><strong>Uploaded:</strong> {new Date(resumes[0].createdAt).toLocaleDateString('en-IN')}</p>
            <Link to="/settings/privacy-security" className="block pt-2">
              <Button size="sm" variant="outline" className="w-full">Edit Resume Permissions</Button>
            </Link>
          </Card>
        </div>
      )}
    </SupportingShell>
  );
}

// Interview Details
export function InterviewDetailPage() {
  const { interviewId } = useParams();
  const [item, setItem] = useState<{
    id: string;
    roleTitle: string;
    salaryRange: string;
    interviewType: string;
    status: string;
    scheduledAt?: string | null;
    meetingLink?: string | null;
    location?: string | null;
    message: string;
    company?: { name: string; location: string };
  } | null>(null);

  useEffect(() => {
    apiRequest<{ invitations: Array<NonNullable<typeof item>> }>('/candidate/invitations')
      .then((r) => {
        const match = (r.invitations || []).find((inv) => inv.id === interviewId) || r.invitations?.[0] || null;
        setItem(match);
      })
      .catch(() => {});
  }, [interviewId]);

  return (
    <SupportingShell
      screen="68"
      moduleLabel="Candidate"
      backTo="/candidate/invitations"
      backLabel="Back to Invitations"
      title="Interview Details"
      subtitle="Structured interview schedule, logistics and authorised communication."
    >
      {!item ? (
        <Card className="border-2 border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No matching interview invitation found for this account.
        </Card>
      ) : (
        <Card className="border-2 border-navy-900 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-navy-900">{item.roleTitle}</h2>
              <p className="text-sm text-slate-600">{item.company?.name || 'Employer'} · {item.salaryRange}</p>
            </div>
            <Badge variant={item.status === 'ACCEPTED' || item.status === 'SCHEDULED' ? 'success' : 'warning'}>
              {item.status}
            </Badge>
          </div>
          <div className="grid gap-3 text-xs sm:grid-cols-2">
            <p className="flex items-center gap-1.5"><Calendar className="h-4 w-4 text-cobalt-700" /> {item.scheduledAt ? new Date(item.scheduledAt).toLocaleString('en-IN') : 'Schedule pending confirmation'}</p>
            <p className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-cobalt-700" /> {item.interviewType} · {item.location || item.meetingLink || 'Link shared upon confirmation'}</p>
          </div>
          <p className="rounded-xl bg-cream-50 p-4 text-sm text-slate-700">{item.message}</p>
          <div className="flex flex-wrap gap-2">
            <Link to="/candidate/messages"><Button size="sm" variant="navy">Message Recruiter</Button></Link>
            <Link to="/ecosystem/interview-spaces"><Button size="sm" variant="outline">Find Nearby Workspace →</Button></Link>
          </div>
        </Card>
      )}
    </SupportingShell>
  );
}
