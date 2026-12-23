import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Building2, IndianRupee, Layers, LayoutGrid } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { SupportingShell } from './SupportingShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

// Floor Map Editor
export function ProviderFloorMapEditorPage() {
  const [workspaces, setWorkspaces] = useState<Array<{ id: string; name: string; city: string; desks?: Array<{ id: string; code: string; status: string; zone: string }> }>>([]);
  useEffect(() => {
    apiRequest<{ workspaces: typeof workspaces }>('/provider/dashboard')
      .then((r) => setWorkspaces(r.workspaces || []))
      .catch(() => {});
  }, []);

  return (
    <SupportingShell
      screen="76"
      moduleLabel="Provider"
      backTo="/provider/inventory"
      backLabel="Back to Inventory"
      title="Floor Map Editor"
      subtitle="Manage real physical desk layouts directly linked to booking inventory."
      actions={<Link to="/provider/inventory"><Button size="sm" variant="navy">Open Full Inventory</Button></Link>}
    >
      <div className="grid gap-4">
        {workspaces.length === 0 ? (
          <Card className="border-2 border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No workspaces found for this provider account.
          </Card>
        ) : (
          workspaces.map((ws) => (
            <Card key={ws.id} className="border-2 border-navy-900 bg-white p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
                <LayoutGrid className="h-4 w-4 text-cobalt-700" /> {ws.name} ({ws.city})
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {(ws.desks || []).map((d) => (
                  <Link
                    key={d.id}
                    to={`/provider/inventory/${d.id}`}
                    className={`rounded-xl border-2 p-3 text-center text-xs font-bold transition-transform hover:-translate-y-0.5 ${
                      d.status === 'AVAILABLE'
                        ? 'border-navy-900 bg-mint/40 text-navy-900'
                        : 'border-navy-900 bg-cream-100 text-slate-600'
                    }`}
                  >
                    <p>{d.code}</p>
                    <p className="text-[10px] font-medium">{d.status}</p>
                  </Link>
                ))}
              </div>
            </Card>
          ))
        )}
      </div>
    </SupportingShell>
  );
}

// Desk Details
export function ProviderInventoryDetailPage() {
  const { inventoryId } = useParams();
  return (
    <SupportingShell
      screen="77"
      moduleLabel="Provider"
      backTo="/provider/floor-map-editor"
      backLabel="Back to Floor Map Editor"
      title={`Desk Details (${inventoryId?.slice(0, 8) || 'Unit'})`}
      subtitle="Single inventory unit linked directly to DeskShare marketplace availability."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-cobalt-700" />
          <p className="font-display text-base font-bold text-navy-900">Inventory ID: {inventoryId}</p>
        </div>
        <p className="text-slate-600">
          Updates to status, pricing, and maintenance blocks are enforced immediately inside the unified booking conflict engine.
        </p>
        <Link to="/provider/inventory"><Button size="sm" variant="navy">Manage in Inventory Portal</Button></Link>
      </Card>
    </SupportingShell>
  );
}

// Listing Preview
export function ProviderListingPreviewPage() {
  const { listingId } = useParams();
  return (
    <SupportingShell
      screen="78"
      moduleLabel="Provider"
      backTo="/provider/listings"
      backLabel="Back to Listings"
      title="Listing Preview"
      subtitle="Preview how your workspace appears to DeskShare customers before publishing."
    >
      <Card className="border-2 border-navy-900 bg-cream-50 p-6 space-y-3 text-xs">
        <Badge variant="warning">PREVIEW MODE</Badge>
        <p className="font-display text-lg font-bold text-navy-900">Workspace Reference: {listingId}</p>
        <p className="text-slate-600">Unapproved listings remain hidden from public discovery until administrator verification is complete.</p>
        <Link to={`/workspaces/${listingId}`}><Button size="sm" variant="navy">Open Marketplace View →</Button></Link>
      </Card>
    </SupportingShell>
  );
}

// Payout Details
export function ProviderPayoutDetailPage() {
  const { payoutId } = useParams();
  return (
    <SupportingShell
      screen="79"
      moduleLabel="Provider"
      backTo="/provider/analytics"
      backLabel="Back to Analytics & Payouts"
      title={`Payout Statement (${payoutId || 'Current'})`}
      subtitle="Transparent breakdown of gross bookings, platform commission and net payable."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <IndianRupee className="h-5 w-5 text-cobalt-700" />
          <Badge variant="warning">CALCULATED (DEMO MODE)</Badge>
        </div>
        <p className="text-slate-600">
          Live bank settlements require Razorpay Route / Stripe Connect credentials. Only gateway-verified PAID transactions are eligible for payout.
        </p>
        <Link to="/provider/analytics"><Button size="sm" variant="outline">Back to Revenue Summary</Button></Link>
      </Card>
    </SupportingShell>
  );
}

// Company Branches
export function CompanyBranchesPage() {
  const [company, setCompany] = useState<{ name?: string; location?: string } | null>(null);
  useEffect(() => {
    apiRequest<{ company: typeof company }>('/company/dashboard')
      .then((r) => setCompany(r.company))
      .catch(() => {});
  }, []);

  return (
    <SupportingShell
      screen="80"
      moduleLabel="Company"
      backTo="/company/dashboard"
      backLabel="Back to Company Dashboard"
      title="Branch Management"
      subtitle="Organise company offices, branch managers and workspace allocations."
    >
      <Card className="border-2 border-navy-900 bg-white p-6">
        <div className="flex items-center gap-3">
          <Building2 className="h-6 w-6 text-cobalt-700" />
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">{company?.name || 'Company HQ'}</h2>
            <p className="text-xs text-slate-600">Primary Branch · {company?.location || 'Mumbai'}</p>
          </div>
          <Badge variant="success" className="ml-auto">ACTIVE</Badge>
        </div>
      </Card>
    </SupportingShell>
  );
}

// Internal Inventory
export function CompanyInternalInventoryPage() {
  return (
    <SupportingShell
      screen="81"
      moduleLabel="Company"
      backTo="/company/spaces"
      backLabel="Back to Office Spaces"
      title="Internal Inventory"
      subtitle="Shared physical desk inventory competing atomically with public DeskShare listings."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        <p className="text-slate-700">
          Every desk uses one authoritative inventory ID across internal employee reservations and DeskShare marketplace bookings, preventing double allocation.
        </p>
        <Link to="/company/spaces"><Button size="sm" variant="navy">Open Company Spaces &amp; Allocation</Button></Link>
      </Card>
    </SupportingShell>
  );
}

// Employee Benefits
export function CompanyEmployeeBenefitsPage() {
  return (
    <SupportingShell
      screen="82"
      moduleLabel="Company"
      backTo="/company/dashboard"
      backLabel="Back to Company Dashboard"
      title="Employee Workspace Benefits"
      subtitle="Manage corporate desk credits, eligible partner spaces and auditable usage."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        <p className="text-slate-700">
          Corporate credits are non-withdrawable workplace allowances tracked separately from personal payment history.
        </p>
        <Link to="/benefits/workspaces"><Button size="sm" variant="navy">Open Corporate Benefits Allowance →</Button></Link>
      </Card>
    </SupportingShell>
  );
}
