import React, { useState } from 'react';
import { differenceInDays, parseISO } from 'date-fns';
import { useScheduleStore } from '../../store/useScheduleStore';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '../ui/Modal';
import { Button } from '../ui/Button';
import { SKILLS } from '../../types';
import type { JobType } from '../../types';

const JOB_TYPES: JobType[] = ['Maintenance', 'Inspection', 'Repair'];

// Generate a sequential-looking WO ID based on current job count + timestamp
function generateJobId(existingCount: number): string {
  return `WO-${2000 + existingCount + 1}`;
}

interface FormState {
  title: string;
  type: JobType;
  site: string;
  requiredSkills: string[];
  startDate: string;
  endDate: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  type: 'Maintenance',
  site: '',
  requiredSkills: [],
  startDate: '',
  endDate: '',
};

export const AddJobModal: React.FC = () => {
  const { isAddJobModalOpen, jobs, addJob, logAction } = useScheduleStore();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const close = () => {
    useScheduleStore.setState({ isAddJobModalOpen: false });
    setForm(EMPTY_FORM);
    setErrors({});
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const toggleSkill = (skill: string) => {
    set(
      'requiredSkills',
      form.requiredSkills.includes(skill)
        ? form.requiredSkills.filter((s) => s !== skill)
        : [...form.requiredSkills, skill]
    );
  };

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!form.title.trim())          next.title = 'Job name is required.';
    if (!form.site.trim())           next.site  = 'Site is required.';
    if (form.requiredSkills.length === 0) next.requiredSkills = 'Select at least one skill.';
    if (!form.startDate)             next.startDate = 'Start date is required.';
    if (!form.endDate)               next.endDate   = 'End date is required.';
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      next.endDate = 'End date must be on or after start date.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const effortDays =
      differenceInDays(parseISO(form.endDate), parseISO(form.startDate)) + 1;

    const newJob = {
      id: generateJobId(jobs.length),
      title: form.title.trim(),
      type: form.type,
      site: form.site.trim(),
      requiredSkills: form.requiredSkills,
      startDate: form.startDate,
      endDate: form.endDate,
      effortDays,
      status: 'Unassigned' as const,
    };

    addJob(newJob);
    logAction(`Created job ${newJob.id} — ${newJob.title}`);
    close();
  };

  const inputClass = (field: keyof FormState) =>
    `w-full px-3 py-2 text-[13px] border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-slate-800 ${
      errors[field] ? 'border-red-300' : 'border-slate-200'
    }`;

  const labelClass = 'block text-[12px] font-medium text-slate-600 mb-1';
  const errorClass = 'mt-1 text-[11px] text-red-600';

  return (
    <Modal isOpen={isAddJobModalOpen} onClose={close} maxWidth="max-w-lg">
      <ModalHeader title="Add New Job" onClose={close} />

      <ModalBody>
        <div className="space-y-4">

          {/* Job Name */}
          <div>
            <label className={labelClass}>
              Job Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Quarterly Panel Inspection"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              className={inputClass('title')}
            />
            {errors.title && <p className={errorClass}>{errors.title}</p>}
          </div>

          {/* Type + Site — side by side */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>
                Job Type <span className="text-red-400">*</span>
              </label>
              <select
                value={form.type}
                onChange={(e) => set('type', e.target.value as JobType)}
                className={inputClass('type')}
              >
                {JOB_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>
                Site <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Rajasthan Solar Farm"
                value={form.site}
                onChange={(e) => set('site', e.target.value)}
                className={inputClass('site')}
              />
              {errors.site && <p className={errorClass}>{errors.site}</p>}
            </div>
          </div>

          {/* Required Skills */}
          <div>
            <label className={labelClass}>
              Required Skills <span className="text-red-400">*</span>
            </label>
            <div className="flex flex-wrap gap-2 p-3 border rounded-lg bg-slate-50 border-slate-200">
              {SKILLS.map((skill) => {
                const selected = form.requiredSkills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`px-2.5 py-1 rounded-full text-[12px] font-medium border transition-colors ${
                      selected
                        ? 'bg-blue-500 text-white border-blue-500'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-600'
                    }`}
                  >
                    {selected && (
                      <span className="mr-1">✓</span>
                    )}
                    {skill}
                  </button>
                );
              })}
            </div>
            {errors.requiredSkills && (
              <p className={errorClass}>{errors.requiredSkills}</p>
            )}
          </div>

          {/* Date range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>
                Start Date <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => set('startDate', e.target.value)}
                className={inputClass('startDate')}
              />
              {errors.startDate && <p className={errorClass}>{errors.startDate}</p>}
            </div>
            <div>
              <label className={labelClass}>
                End Date <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                value={form.endDate}
                min={form.startDate}
                onChange={(e) => set('endDate', e.target.value)}
                className={inputClass('endDate')}
              />
              {errors.endDate && <p className={errorClass}>{errors.endDate}</p>}
            </div>
          </div>

          {/* Effort preview */}
          {form.startDate && form.endDate && form.endDate >= form.startDate && (
            <p className="text-[12px] text-slate-500">
              Duration:{' '}
              <span className="font-medium text-slate-700">
                {differenceInDays(parseISO(form.endDate), parseISO(form.startDate)) + 1} day
                {differenceInDays(parseISO(form.endDate), parseISO(form.startDate)) + 1 !== 1 ? 's' : ''}
              </span>
            </p>
          )}

        </div>
      </ModalBody>

      <ModalFooter>
        <Button variant="secondary" onClick={close}>Cancel</Button>
        <Button variant="primary" onClick={handleSubmit}>
          Create Job →
        </Button>
      </ModalFooter>
    </Modal>
  );
};
