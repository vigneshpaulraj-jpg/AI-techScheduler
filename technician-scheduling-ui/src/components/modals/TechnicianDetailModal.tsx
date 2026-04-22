import React, { useState, useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { useScheduleStore } from '../../store/useScheduleStore';
import { Modal, ModalBody } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import type { BadgeVariant } from '../ui/Badge';
import type { TechnicianStatus, EmploymentType } from '../../types';
import { SKILLS, REGIONS } from '../../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function statusVariant(status: TechnicianStatus): BadgeVariant {
  switch (status) {
    case 'Available': return 'green';
    case 'Assigned':  return 'blue';
    case 'On Leave':  return 'orange';
  }
}

function fmt(iso: string) {
  return format(parseISO(iso), 'd MMM yyyy');
}

const today = () => new Date().toISOString().split('T')[0];

// ─── Availability insight ─────────────────────────────────────────────────────

interface AvailabilityInsightProps {
  technicianId: string;
}

const AvailabilityInsight: React.FC<AvailabilityInsightProps> = ({ technicianId }) => {
  const { assignments, leaves, getTechnicianStatus, jobs } = useScheduleStore();
  const status = getTechnicianStatus(technicianId);
  const todayStr = today();

  const insight = useMemo(() => {
    if (status === 'On Leave') {
      // Find the active leave and show its end date
      const activeLeave = leaves
        .filter(
          (l) =>
            l.technicianId === technicianId &&
            l.startDate <= todayStr &&
            l.endDate >= todayStr
        )
        .sort((a, b) => (a.endDate > b.endDate ? -1 : 1))[0];

      return activeLeave
        ? { label: 'On leave until', value: fmt(activeLeave.endDate), note: activeLeave.notes }
        : { label: 'On leave until', value: 'Unknown' };
    }

    if (status === 'Assigned') {
      // Find the latest active assignment end date
      const activeAssignments = assignments.filter(
        (a) =>
          a.technicianId === technicianId &&
          a.startDate <= todayStr &&
          a.endDate >= todayStr
      );
      const latest = activeAssignments.sort((a, b) =>
        a.endDate > b.endDate ? -1 : 1
      )[0];

      if (latest) {
        const job = jobs.find((j) => j.id === latest.jobId);
        return {
          label: 'Assigned until',
          value: fmt(latest.endDate),
          note: job ? `${job.id} — ${job.title}` : undefined,
        };
      }
    }

    // Available — find the next upcoming assignment if any
    const upcoming = assignments
      .filter((a) => a.technicianId === technicianId && a.startDate > todayStr)
      .sort((a, b) => (a.startDate < b.startDate ? -1 : 1))[0];

    if (upcoming) {
      const job = jobs.find((j) => j.id === upcoming.jobId);
      return {
        label: 'Next assignment',
        value: fmt(upcoming.startDate),
        note: job ? `${job.id} — ${job.title}` : undefined,
      };
    }

    return { label: 'Next available', value: 'Now' };
  }, [status, technicianId, assignments, leaves, jobs, todayStr]);

  const iconColor =
    status === 'Available' ? 'text-green-500' :
    status === 'Assigned'  ? 'text-blue-500'  :
                             'text-orange-400';

  return (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
      <svg
        className={`w-4 h-4 mt-0.5 flex-shrink-0 ${iconColor}`}
        fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      <div>
        <p className="text-[12px] text-slate-500">{insight.label}</p>
        <p className="text-[14px] font-semibold text-slate-900">{insight.value}</p>
        {insight.note && (
          <p className="text-[11px] text-slate-400 mt-0.5">{insight.note}</p>
        )}
      </div>
    </div>
  );
};

// ─── Modal ────────────────────────────────────────────────────────────────────

export const TechnicianDetailModal: React.FC = () => {
  const { technicians, selectedTechnicianId, getTechnicianStatus, updateTechnician, logAction } = useScheduleStore();

  const tech = technicians.find((t) => t.id === selectedTechnicianId) ?? null;
  const isOpen = tech !== null;

  const [isEditing, setIsEditing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSkillPicker, setShowSkillPicker] = useState(false);
  
  // Editable fields
  const [editRegion, setEditRegion] = useState('');
  const [editEmploymentType, setEditEmploymentType] = useState<EmploymentType>('Permanent');
  const [editSkills, setEditSkills] = useState<string[]>([]);
  const [editShiftStart, setEditShiftStart] = useState('');
  const [editShiftEnd, setEditShiftEnd] = useState('');

  const close = () => {
    useScheduleStore.setState({ selectedTechnicianId: null });
    setIsEditing(false);
    setShowConfirm(false);
    setShowSkillPicker(false);
  };

  const startEdit = () => {
    if (!tech) return;
    setEditRegion(tech.region);
    setEditEmploymentType(tech.employmentType);
    setEditSkills([...tech.skills]);
    setEditShiftStart(tech.shiftStart);
    setEditShiftEnd(tech.shiftEnd);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setShowSkillPicker(false);
  };

  const saveChanges = () => {
    setShowConfirm(true);
  };

  const confirmSave = () => {
    if (!tech) return;
    
    updateTechnician(tech.id, {
      region: editRegion,
      employmentType: editEmploymentType,
      skills: editSkills,
      shiftStart: editShiftStart,
      shiftEnd: editShiftEnd,
    });
    
    logAction(`Updated technician details for ${tech.name}`);
    setShowConfirm(false);
    setIsEditing(false);
    setShowSkillPicker(false);
  };

  const cancelConfirm = () => {
    setShowConfirm(false);
  };

  const toggleSkill = (skill: string) => {
    if (editSkills.includes(skill)) {
      setEditSkills(editSkills.filter((s) => s !== skill));
    } else {
      setEditSkills([...editSkills, skill]);
    }
  };

  if (!tech) return null;

  const status = getTechnicianStatus(tech.id);
  const availableSkills = SKILLS.filter((s) => !editSkills.includes(s));

  return (
    <>
      <Modal isOpen={isOpen && !showConfirm} onClose={close} maxWidth="max-w-md">
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[13px] font-bold flex-shrink-0 select-none">
              {tech.avatarInitials}
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900 leading-tight">
                {tech.name}
              </h2>
              <p className="text-[12px] text-slate-400 leading-tight">{tech.id}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={statusVariant(status)}>{status}</Badge>
            <button
              onClick={close}
              className="text-slate-400 hover:text-slate-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <ModalBody className="space-y-5">

          {/* ── Basic info ── */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1">
                Region
              </p>
              {isEditing ? (
                <select
                  value={editRegion}
                  onChange={(e) => setEditRegion(e.target.value)}
                  className="w-full text-[13px] text-slate-800 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-slate-300 transition-colors appearance-none cursor-pointer"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 0.5rem center',
                    backgroundSize: '1.25rem',
                    paddingRight: '2.5rem',
                  }}
                >
                  {REGIONS.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-[13px] text-slate-800">{tech.region}</p>
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1">
                Employment
              </p>
              {isEditing ? (
                <select
                  value={editEmploymentType}
                  onChange={(e) => setEditEmploymentType(e.target.value as EmploymentType)}
                  className="w-full text-[13px] text-slate-800 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-slate-300 transition-colors appearance-none cursor-pointer"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 0.5rem center',
                    backgroundSize: '1.25rem',
                    paddingRight: '2.5rem',
                  }}
                >
                  <option value="Permanent">Permanent</option>
                  <option value="Contractor">Contractor</option>
                </select>
              ) : (
                <p className="text-[13px] text-slate-800">{tech.employmentType}</p>
              )}
            </div>
            <div className="col-span-2">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1">
                Shift
              </p>
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={editShiftStart}
                    onChange={(e) => setEditShiftStart(e.target.value)}
                    className="flex-1 text-[13px] text-slate-800 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-slate-300 transition-colors"
                  />
                  <span className="text-slate-400 text-[13px]">–</span>
                  <input
                    type="time"
                    value={editShiftEnd}
                    onChange={(e) => setEditShiftEnd(e.target.value)}
                    className="flex-1 text-[13px] text-slate-800 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-slate-300 transition-colors"
                  />
                </div>
              ) : (
                <p className="text-[13px] text-slate-800">
                  {tech.shiftStart} – {tech.shiftEnd}
                </p>
              )}
            </div>
          </div>

          {/* ── Skills ── */}
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-2">
              Skills
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(isEditing ? editSkills : tech.skills).map((skill) => (
                <span
                  key={skill}
                  className={`px-2.5 py-1 bg-blue-50 text-blue-700 text-[12px] font-medium rounded-full border border-blue-100 ${
                    isEditing ? 'cursor-pointer hover:bg-blue-100 transition-colors' : ''
                  }`}
                  onClick={isEditing ? () => toggleSkill(skill) : undefined}
                >
                  {skill}
                  {isEditing && (
                    <span className="ml-1.5 text-blue-500">×</span>
                  )}
                </span>
              ))}
              {isEditing && (
                <button
                  onClick={() => setShowSkillPicker(!showSkillPicker)}
                  className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[12px] font-medium rounded-full border border-slate-200 hover:bg-slate-200 transition-colors"
                >
                  + Add Skill
                </button>
              )}
            </div>

            {/* Skill picker dropdown */}
            {isEditing && showSkillPicker && availableSkills.length > 0 && (
              <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">
                  Available Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {availableSkills.map((skill) => (
                    <button
                      key={skill}
                      onClick={() => toggleSkill(skill)}
                      className="px-2.5 py-1 bg-white text-slate-500 text-[12px] font-medium rounded-full border border-slate-300 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-colors"
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Availability insight ── */}
          {!isEditing && (
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-2">
                Availability
              </p>
              <AvailabilityInsight technicianId={tech.id} />
            </div>
          )}

          {/* ── Action buttons ── */}
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            {isEditing ? (
              <>
                <Button variant="secondary" onClick={cancelEdit}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={saveChanges}>
                  Save Changes
                </Button>
              </>
            ) : (
              <Button variant="primary" onClick={startEdit}>
                Edit
              </Button>
            )}
          </div>

        </ModalBody>
      </Modal>

      {/* Confirmation Modal */}
      <Modal isOpen={showConfirm} onClose={cancelConfirm} maxWidth="max-w-sm">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-[15px] font-semibold text-slate-900">Confirm Changes</h2>
        </div>
        <ModalBody>
          <p className="text-[13px] text-slate-600 mb-6">
            Save changes to technician details?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={cancelConfirm}>
              Cancel
            </Button>
            <Button variant="primary" onClick={confirmSave}>
              Confirm
            </Button>
          </div>
        </ModalBody>
      </Modal>
    </>
  );
};
