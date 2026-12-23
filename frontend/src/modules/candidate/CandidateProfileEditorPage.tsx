import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';

interface EduItem { institution: string; degree: string; field?: string; startYear?: string; endYear?: string; grade?: string }
interface ExpItem { title: string; company: string; duration: string; location?: string; summary: string }
interface ProjectItem { name: string; description: string; tech: string; url?: string }
interface LangItem { language: string; proficiency: string }
interface AchievementItem { title: string; issuer: string; date?: string }

export function CandidateProfileEditorPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileId, setProfileId] = useState('');
  const [completionPct, setCompletionPct] = useState(0);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('Mumbai');
  const [yearsExperience, setYearsExperience] = useState('0');
  const [skills, setSkills] = useState<{ name: string; level: string }[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState('Intermediate');
  const [education, setEducation] = useState<EduItem[]>([]);
  const [experience, setExperience] = useState<ExpItem[]>([]);
  const [internships, setInternships] = useState<ExpItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [certifications, setCertifications] = useState<string[]>([]);
  const [newCert, setNewCert] = useState('');
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [languages, setLanguages] = useState<LangItem[]>([]);
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{
      profile: {
        id: string;
        headline: string;
        bio: string;
        preferredLocation: string;
        yearsExperience: number;
        education: EduItem[];
        experience: ExpItem[];
        internships: ExpItem[];
        projects: ProjectItem[];
        certifications: string[];
        achievements: AchievementItem[];
        languages: LangItem[];
        githubUrl: string | null;
        linkedinUrl: string | null;
        portfolioUrl: string | null;
        skills: { skill: { name: string }; level: string }[];
      };
      completion: { total: number };
    }>('/candidate/profile')
      .then((res) => {
        const p = res.profile;
        setProfileId(p.id);
        setCompletionPct(res.completion.total);
        setHeadline(p.headline || '');
        setBio(p.bio || '');
        setPreferredLocation(p.preferredLocation || 'Mumbai');
        setYearsExperience(String(p.yearsExperience || 0));
        setSkills((p.skills || []).map((s) => ({ name: s.skill.name, level: s.level })));
        setEducation(Array.isArray(p.education) ? p.education : []);
        setExperience(Array.isArray(p.experience) ? p.experience : []);
        setInternships(Array.isArray(p.internships) ? p.internships : []);
        setProjects(Array.isArray(p.projects) ? p.projects : []);
        setCertifications(Array.isArray(p.certifications) ? p.certifications : []);
        setAchievements(Array.isArray(p.achievements) ? p.achievements : []);
        setLanguages(Array.isArray(p.languages) ? p.languages : []);
        setGithubUrl(p.githubUrl || '');
        setLinkedinUrl(p.linkedinUrl || '');
        setPortfolioUrl(p.portfolioUrl || '');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    setError('');
    try {
      const res = await apiRequest<{ profile: { profileCompletion: number } }>('/candidate/profile', {
        method: 'PUT',
        body: JSON.stringify({
          headline,
          bio,
          preferredLocation,
          yearsExperience: Number(yearsExperience) || 0,
          skills,
          education,
          experience,
          internships,
          projects,
          certifications,
          achievements,
          languages,
          githubUrl: githubUrl || null,
          linkedinUrl: linkedinUrl || null,
          portfolioUrl: portfolioUrl || null,
        }),
      });
      setCompletionPct(res.profile.profileCompletion);
      setMsg('Professional profile saved! Completion updated.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading profile editor...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge className="bg-sticky text-ink">Professional Profile</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Your Professional Identity
          </h1>
          <p className="text-xs font-semibold text-slate-600">
            Profile completion: <strong className="text-cobalt">{completionPct}%</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {profileId && (
            <Link to={`/talent/${profileId}`}>
              <Button variant="outline" size="sm">Preview Public Profile</Button>
            </Link>
          )}
          <Button variant="navy" size="sm" disabled={saving} onClick={handleSave}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Profile
          </Button>
        </div>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      {/* Headline & Summary */}
      <Card id="summary" className="space-y-4 p-6">
        <h2 className="font-display text-lg font-extrabold text-ink">Tell your professional story</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-ink">Professional Headline</label>
            <Input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. Computer Engineering Student | Java & React" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Current City</label>
            <Input value={preferredLocation} onChange={(e) => setPreferredLocation(e.target.value)} placeholder="Mumbai" />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-bold text-ink">
              Summary ({bio.trim() ? bio.trim().split(/\s+/).length : 0} words)
            </label>
            <Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Introduce your strengths, background, and problems you enjoy solving..." />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Experience (yrs)</label>
            <Input type="number" min={0} max={50} value={yearsExperience} onChange={(e) => setYearsExperience(e.target.value)} />
          </div>
        </div>
      </Card>

      {/* Skills */}
      <Card id="skills" className="space-y-4 p-6">
        <h2 className="font-display text-lg font-extrabold text-ink">Technical &amp; Soft Skills</h2>
        <div className="flex flex-wrap gap-2">
          {skills.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-cream-50 px-3 py-1 text-xs font-bold text-ink">
              {s.name} <span className="text-[10px] text-slate-500">· {s.level}</span>
              <button
                type="button"
                onClick={() => setSkills(skills.filter((x) => x.name !== s.name))}
                className="text-red-600 hover:text-red-800"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Add skill (e.g. TypeScript, Java, Communication)"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            className="max-w-xs"
          />
          <Select value={newSkillLevel} onChange={(e) => setNewSkillLevel(e.target.value)} className="max-w-[160px]">
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Expert">Expert</option>
          </Select>
          <Button
            type="button"
            variant="sticky"
            size="sm"
            onClick={() => {
              const name = newSkill.trim();
              if (!name || skills.some((x) => x.name.toLowerCase() === name.toLowerCase())) return;
              setSkills([...skills, { name, level: newSkillLevel }]);
              setNewSkill('');
            }}
          >
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>
      </Card>

      {/* Education */}
      <Card id="education" className="space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-ink">Education</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEducation([...education, { institution: '', degree: '', field: '', endYear: '' }])}
          >
            <Plus className="h-4 w-4" /> Add Education
          </Button>
        </div>
        {education.map((ed, idx) => (
          <div key={idx} className="grid gap-2 rounded-xl border-2 border-ink/15 bg-cream-50 p-3 sm:grid-cols-4">
            <Input placeholder="Institution" value={ed.institution} onChange={(e) => setEducation(education.map((x, i) => i === idx ? { ...x, institution: e.target.value } : x))} />
            <Input placeholder="Degree" value={ed.degree} onChange={(e) => setEducation(education.map((x, i) => i === idx ? { ...x, degree: e.target.value } : x))} />
            <Input placeholder="Year (e.g. 2026)" value={ed.endYear || ''} onChange={(e) => setEducation(education.map((x, i) => i === idx ? { ...x, endYear: e.target.value } : x))} />
            <Button type="button" variant="destructive" size="sm" onClick={() => setEducation(education.filter((_, i) => i !== idx))}>
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </Button>
          </div>
        ))}
      </Card>

      {/* Experience & Internships */}
      <Card id="experience" className="space-y-5 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-ink">Work Experience</h2>
          <Button type="button" variant="outline" size="sm" onClick={() => setExperience([...experience, { title: '', company: '', duration: '', summary: '' }])}>
            <Plus className="h-4 w-4" /> Add Role
          </Button>
        </div>
        {experience.map((ex, idx) => (
          <div key={idx} className="space-y-2 rounded-xl border-2 border-ink/15 bg-cream-50 p-3">
            <div className="grid gap-2 sm:grid-cols-3">
              <Input placeholder="Job title" value={ex.title} onChange={(e) => setExperience(experience.map((x, i) => i === idx ? { ...x, title: e.target.value } : x))} />
              <Input placeholder="Company" value={ex.company} onChange={(e) => setExperience(experience.map((x, i) => i === idx ? { ...x, company: e.target.value } : x))} />
              <Input placeholder="Duration (e.g. 2023–2025)" value={ex.duration} onChange={(e) => setExperience(experience.map((x, i) => i === idx ? { ...x, duration: e.target.value } : x))} />
            </div>
            <Textarea placeholder="Key impact & responsibilities" value={ex.summary} onChange={(e) => setExperience(experience.map((x, i) => i === idx ? { ...x, summary: e.target.value } : x))} />
            <Button type="button" variant="destructive" size="sm" onClick={() => setExperience(experience.filter((_, i) => i !== idx))}>Remove</Button>
          </div>
        ))}

        <div className="border-t border-ink/15 pt-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-extrabold text-ink">Internships (counts toward experience)</h3>
            <Button type="button" variant="outline" size="sm" onClick={() => setInternships([...internships, { title: '', company: '', duration: '', summary: '' }])}>
              <Plus className="h-4 w-4" /> Add Internship
            </Button>
          </div>
          {internships.map((it, idx) => (
            <div key={idx} className="mb-2 space-y-2 rounded-xl border-2 border-ink/15 bg-white p-3">
              <div className="grid gap-2 sm:grid-cols-3">
                <Input placeholder="Internship title" value={it.title} onChange={(e) => setInternships(internships.map((x, i) => i === idx ? { ...x, title: e.target.value } : x))} />
                <Input placeholder="Company" value={it.company} onChange={(e) => setInternships(internships.map((x, i) => i === idx ? { ...x, company: e.target.value } : x))} />
                <Input placeholder="Duration" value={it.duration} onChange={(e) => setInternships(internships.map((x, i) => i === idx ? { ...x, duration: e.target.value } : x))} />
              </div>
              <Button type="button" variant="destructive" size="sm" onClick={() => setInternships(internships.filter((_, i) => i !== idx))}>Remove</Button>
            </div>
          ))}
        </div>
      </Card>

      {/* Projects Gallery */}
      <Card id="projects" className="space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-ink">Projects Portfolio</h2>
          <Button type="button" variant="outline" size="sm" onClick={() => setProjects([...projects, { name: '', description: '', tech: '', url: '' }])}>
            <Plus className="h-4 w-4" /> Add Project
          </Button>
        </div>
        {projects.map((pr, idx) => (
          <div key={idx} className="space-y-2 rounded-xl border-2 border-ink/15 bg-cream-50 p-3">
            <div className="grid gap-2 sm:grid-cols-3">
              <Input placeholder="Project name" value={pr.name} onChange={(e) => setProjects(projects.map((x, i) => i === idx ? { ...x, name: e.target.value } : x))} />
              <Input placeholder="Tech stack (comma-separated)" value={pr.tech} onChange={(e) => setProjects(projects.map((x, i) => i === idx ? { ...x, tech: e.target.value } : x))} />
              <Input placeholder="GitHub / Live demo URL" value={pr.url || ''} onChange={(e) => setProjects(projects.map((x, i) => i === idx ? { ...x, url: e.target.value } : x))} />
            </div>
            <Textarea placeholder="Problem solved & your contribution" value={pr.description} onChange={(e) => setProjects(projects.map((x, i) => i === idx ? { ...x, description: e.target.value } : x))} />
            <Button type="button" variant="destructive" size="sm" onClick={() => setProjects(projects.filter((_, i) => i !== idx))}>Remove</Button>
          </div>
        ))}
      </Card>

      {/* Certifications & Achievements & Languages */}
      <Card id="certifications" className="space-y-4 p-6">
        <h2 className="font-display text-lg font-extrabold text-ink">Certifications &amp; Links</h2>
        <div className="flex flex-wrap gap-2">
          {certifications.map((c) => (
            <span key={c} className="inline-flex items-center gap-1 rounded-full border border-ink bg-sticky/60 px-3 py-1 text-xs font-bold">
              {c} <button type="button" onClick={() => setCertifications(certifications.filter((x) => x !== c))}>×</button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <Input placeholder="Add certification (self-reported)" value={newCert} onChange={(e) => setNewCert(e.target.value)} className="max-w-sm" />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (!newCert.trim()) return;
              setCertifications([...certifications, newCert.trim()]);
              setNewCert('');
            }}
          >
            Add
          </Button>
        </div>
        <div className="grid gap-3 pt-2 sm:grid-cols-3">
          <Input placeholder="GitHub URL" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} />
          <Input placeholder="LinkedIn URL" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
          <Input placeholder="Portfolio URL" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} />
        </div>
      </Card>

      <div className="flex justify-end">
        <Button variant="sticky" disabled={saving} onClick={handleSave}>
          {saving ? 'Saving...' : 'Save All Changes'}
        </Button>
      </div>
    </div>
  );
}
