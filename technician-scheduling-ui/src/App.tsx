import './App.css';
import { AppShell } from './components/layout/AppShell';
import { FilterBar } from './components/filters/FilterBar';
import { GanttChart } from './components/gantt/GanttChart';
import { JobListPanel } from './components/panels/JobListPanel';
import { AssignmentModal } from './components/modals/AssignmentModal';
import { LeaveModal } from './components/modals/LeaveModal';
import { AddJobModal } from './components/modals/AddJobModal';
import { ActivityLog } from './components/panels/ActivityLog';
import { TechnicianDetailModal } from './components/modals/TechnicianDetailModal';

function App() {
  return (
    <AppShell
      filterBar={<FilterBar />}
      ganttChart={<GanttChart />}
      jobListPanel={<JobListPanel />}
      overlays={
        <>
          <AssignmentModal />
          <LeaveModal />
          <AddJobModal />
          <ActivityLog />
          <TechnicianDetailModal />
        </>
      }
    />
  );
}

export default App;
