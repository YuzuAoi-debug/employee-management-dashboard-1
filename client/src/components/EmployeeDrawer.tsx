/**
 * Civic Ledger visual reminder: profile details should feel like a focused
 * record review. Sensitive identifiers are synthetic and masked, while the
 * primary hierarchy stays identity → contact → employment → lifecycle.
 */

import { ArrowUpRight, Home, Mail, MapPin, Phone, ShieldCheck, UserRound, X } from "lucide-react";
import type { Employee } from "@/data/dashboard";
import { StatusPill } from "@/components/StatusPill";
import { EmployeeAuditTimeline } from "@/components/EmployeeAuditTimeline";

type EmployeeDrawerProps = {
  employee: Employee | null;
  onClose: () => void;
  onEdit?: (employee: Employee) => void;
};

export function EmployeeDrawer({ employee, onClose, onEdit }: EmployeeDrawerProps) {
  return <>
    <button className={`fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px] transition-opacity ${employee ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={onClose} aria-label="Close employee details" />
    <aside className={`fixed inset-y-0 right-0 z-50 w-full max-w-[520px] overflow-y-auto border-l border-line bg-white px-5 py-6 shadow-[-20px_0_60px_rgba(22,37,54,0.14)] transition-transform duration-300 ease-out sm:px-7 sm:py-8 ${employee ? "translate-x-0" : "translate-x-full"}`} aria-label="Employee profile details">
      {employee && <div className="min-h-full pb-4">
        <div className="flex items-center justify-between"><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink/35"><span className="h-[3px] w-8 bg-persimmon" />Employee profile</div><button className="rounded-lg p-2 text-ink/45 transition hover:bg-fog hover:text-ink" onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button></div>
        <div className="mt-9 flex items-start gap-4"><span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-butter font-display text-[20px] font-semibold text-ink">{employee.initials}</span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-[25px] font-semibold tracking-[-0.06em] text-ink">{employee.name}</h2><StatusPill status={employee.status} /></div><p className="mt-2 text-[12px] text-ink/50">{employee.role} · {employee.department}</p><p className="mt-2 font-mono text-[10px] text-ink/38">Record {employee.id}</p></div></div>

        <div className="mt-8 grid grid-cols-2 gap-3"><QuickFact label="Pay grade" value={employee.payGrade} /><QuickFact label="Employment" value={employee.employmentType} /><QuickFact label="Work mode" value={employee.workMode} /><QuickFact label="Manager" value={employee.manager} /></div>

        <ProfileSection eyebrow="Contact & home" icon={<UserRound className="h-3.5 w-3.5" />}><div className="grid gap-3"><ContactRow icon={<Mail className="h-4 w-4" />} label="Work email" value={employee.email} href={`mailto:${employee.email}`} /><ContactRow icon={<Mail className="h-4 w-4" />} label="Personal Gmail" value={employee.personalEmail} href={employee.personalEmail.includes("@") ? `mailto:${employee.personalEmail}` : undefined} /><ContactRow icon={<Phone className="h-4 w-4" />} label="Phone" value={employee.phone} href={employee.phone.startsWith("+") ? `tel:${employee.phone.replace(/\s/g, "")}` : undefined} /><ContactRow icon={<Home className="h-4 w-4" />} label="Home address" value={employee.homeAddress} /></div></ProfileSection>

        <ProfileSection eyebrow="Employment record" icon={<MapPin className="h-3.5 w-3.5" />}><div className="grid grid-cols-2 gap-x-5 gap-y-4"><Detail label="Joined Northstar" value={employee.joined} /><Detail label="Cost center" value={employee.costCenter} /><Detail label="Location" value={employee.location} /><Detail label="Probation" value={employee.probationEnd} /><Detail label="Last review" value={employee.lastReview} /><Detail label="Employee ID" value={employee.id} mono /></div></ProfileSection>

        <ProfileSection eyebrow="Tax & emergency" icon={<ShieldCheck className="h-3.5 w-3.5" />}><div className="grid grid-cols-2 gap-x-5 gap-y-4"><Detail label="Taxpayer ID" value={employee.taxpayerIdMasked} mono /><Detail label="Emergency contact" value={employee.emergencyContactName} /><Detail label="Relationship" value={employee.emergencyContactRelationship} /><Detail label="Emergency phone" value={employee.emergencyContactPhone} /></div><p className="mt-4 rounded-xl bg-butter/55 px-3 py-2.5 font-mono text-[9px] leading-relaxed text-[#8A6C2C]">Sensitive identifiers are masked in this workspace preview. Production access should be permissioned and audited.</p></ProfileSection>
        <EmployeeAuditTimeline events={employee.auditTrail ?? []} />

        <button className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-[12px] font-semibold text-white transition hover:bg-[#273B50]" onClick={() => onEdit ? onEdit(employee) : window.alert("Profile editing will connect to the employee API.")}>Edit employee record <ArrowUpRight className="h-3.5 w-3.5" /></button>
      </div>}
    </aside>
  </>;
}

function QuickFact({ label, value }: { label: string; value: string }) { return <div className="rounded-xl bg-fog p-3"><span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">{label}</span><p className="mt-2 truncate text-[12px] font-medium text-ink">{value}</p></div>; }
function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) { return <div className="min-w-0"><dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/35">{label}</dt><dd className={`mt-1.5 break-words text-[11px] text-ink/65 ${mono ? "font-mono" : "font-medium"}`}>{value}</dd></div>; }
function ContactRow({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: string; href?: string }) { const content = <><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-fog text-ink/38">{icon}</span><span className="min-w-0"><span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-ink/35">{label}</span><span className="mt-1 block break-words text-[11px] text-ink/68">{value}</span></span></>; return href ? <a href={href} className="flex items-start gap-3 transition hover:text-persimmon">{content}</a> : <div className="flex items-start gap-3">{content}</div>; }
function ProfileSection({ eyebrow, icon, children }: { eyebrow: string; icon: React.ReactNode; children: React.ReactNode }) { return <section className="mt-8 border-t border-line pt-6"><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink/35">{icon}{eyebrow}</div><dl className="mt-4">{children}</dl></section>; }
