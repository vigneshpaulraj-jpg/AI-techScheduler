import React, { useState, useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { useScheduleStore } from '../../store/useScheduleStore';
import { getAvailableTechnicians } from '../../hooks/useAvailability';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Tooltip } from '../ui/Tooltip';

export const AssignmentModal: React.FC = () => {
  const {
    assignmentModalJob: job,
    technicians,
    assignments,
    leaves,
    closeAssignmentModal,
    addAssignment,
    logAction,
  } = useScheduleStore();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState('');

  const availability = useMemo(() => {
    if (!job) return [];
    return getAvailableTechnicians(job, technicians, assignments, leaves);
  }, [job, technicians, assignments, leaves]);

  // Available first, then incompatible
  const sorted = useMemo(
    () => [...availability].sort((a, b) => (a.isAvailable === b.isAvailable ? 0 : a.isAvailable ? -1 : 1)),
    [availability]
  );

  const toggleSelect = (id: string) => {
    setError('');
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    if (selectedIds.length === 0) {
      setError('Please select at least one technician.');
      return;
    }
    if (!job) return;

    selectedIds.forEach((techId) => {
      const tech = technicians.find((t) => t.id === techId);
      addAssignment({
        id: `ASG-${Date.now()}-${techId}`,
        jobId: job.id,
        technicianId: techId,
        startDate: job.startDate,
        endDate: job.endDate,
      });
      logAction(`Assigned ${job.id} (${job.title}) to ${tech?.name ?? techId}`);
    });

    setSelectedIds([]);
    closeAssignmentModal();
  };

  const handleClose = () => {
    setSelectedIds([]);
    setError('');
    closeAssignmentModal();
  };

  const fmt = (d: string) => format(parseISO(d), 'd MMM yyyy');

  if (!job) return null;

  return (
    <Modal isOpen={!!job} onClose={handleClose} maxWidth="max-w-xl">
      <ModalHeader title="Assign Job" onClose={handleClose} />

      {/* Job details */}
      <div className="px-6 py-3 bg-slate-50 border-b border-slate-200">
        <p className="text-[14px] font-semibold text-slate-900">
          {job.id} · {job.type} · {job.site}
        </p>
        <p className="text-[12px] text-slate-500 mt-0.5">
          {fmt(job.startDate)} – {fmt(job.endDate)}
          &nbsp;·&nbsp;
          Skills: {job.requiredSkills.join(', ')}
        </p>
      </div>

      <ModalBody className="p-0">
        <p className="px-6 pt-4 pb-2 text-[12px] font-semibold text-slate-500 uppercase tracking-wide">
          Available Technicians
        </p>

        <div className="overflow-y-auto max-h-72 divide-y divide-slate-100">
          {sorted.map(({ technician, isAvailable, workloadPercent, conflicts }) => {
            const isSelected = selectedIds.includes(technician.id);

            const row = (
              <div
                key={technician.id}
                onClick={() => isAvailable && toggleSelect(technician.id)}
                className={[
                  'flex items-center gap-3 px-6 py-3 transition-colors',
                  isAvailable
                    ? isSelected
                      ? 'bg-blue-50 cursor-pointer'
                      : 'hover:bg-slate-50 cursor-pointer'
                    : 'opacity-50 cursor-not-allowed',
                ].join(' ')}
              >
                {/* Avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-semibold flex-shrink-0 ${
                  isSelected ? 'bg-blue-500 text-white' : 'bg-blue-100 text-blue-700'
                }`}>
                  {technician.avatarInitials}
                </div>

                {/* Name + region + skills */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-medium text-slate-900">{technician.name}</span>
                    <span className="text-[11px] text-slate-400">{technician.region}</span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {technician.skills.map((s) => (
                      <span key={s} className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                        job.requiredSkills.includes(s)
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Workload bar */}
                <div className="w-24 flex-shrink-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] text-slate-400">Workload</span>
                    <span className="text-[10px] font-medium text-slate-600">{workloadPercent}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        workloadPercent > 80 ? 'bg-orange-400' : 'bg-blue-400'
                      }`}
                      style={{ width: `${workloadPercent}%` }}
                    />
                  </div>
                </div>

                {/* Selected ring indicator */}
                {isAvailable && (
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                    isSelected ? 'border-blue-500 bg-blue-500' : 'border-slate-300'
                  }`}>
                    {isSelected && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                )}
              </div>
            );

            if (!isAvailable) {
              return (
                <Tooltip
                  key={technician.id}
                  content={conflicts.join(' · ')}
                >
                  {row as React.ReactElement}
                </Tooltip>
              );
            }
            return row;
          })}

          {sorted.length === 0 && (
            <p className="px-6 py-8 text-center text-[13px] text-slate-400">
              No technicians found
            </p>
          )}
        </div>

        {/* Selected summary */}
        {selectedIds.length > 0 && (
          <div className="px-6 py-2 border-t border-slate-100 bg-blue-50">
            <p className="text-[12px] text-blue-700 font-medium">
              Selected:{' '}
              {selectedIds
                .map((id) => technicians.find((t) => t.id === id)?.name)
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>
        )}

        {/* Inline error */}
        {error && (
          <p className="px-6 py-2 text-[12px] text-red-600 font-medium">{error}</p>
        )}
      </ModalBody>

      <ModalFooter>
        <Button variant="secondary" onClick={handleClose}>Cancel</Button>
        <Button variant="primary" onClick={handleConfirm}>
          Confirm Assign →
        </Button>
      </ModalFooter>
    </Modal>
  );
};
