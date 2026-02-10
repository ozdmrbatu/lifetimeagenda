'use client';

import React from 'react';
import AppLayout from '@/components/layout/AppLayout';
import DashboardPage from '@/components/dashboard/DashboardPage';
import TasksPage from '@/components/tasks/TasksPage';
import CalendarPage from '@/components/calendar/CalendarPage';
import FinancePage from '@/components/finance/FinancePage';
import GoalsPage from '@/components/goals/GoalsPage';
import NotesPage from '@/components/notes/NotesPage';
import RemindersPage from '@/components/reminders/RemindersPage';
import SettingsPage from '@/components/settings/SettingsPage';

export default function Home() {
  return (
    <AppLayout>
      {(activePage, setActivePage, openModal, setOpenModal) => (
        <>
          {activePage === 'dashboard' && (
            <DashboardPage onNavigate={(page) => setActivePage(page as any)} />
          )}
          {activePage === 'tasks' && (
            <TasksPage openModal={openModal} setOpenModal={setOpenModal} />
          )}
          {activePage === 'calendar' && (
            <CalendarPage openModal={openModal} setOpenModal={setOpenModal} />
          )}
          {activePage === 'finance' && (
            <FinancePage openModal={openModal} setOpenModal={setOpenModal} />
          )}
          {activePage === 'goals' && (
            <GoalsPage openModal={openModal} setOpenModal={setOpenModal} />
          )}
          {activePage === 'notes' && (
            <NotesPage openModal={openModal} setOpenModal={setOpenModal} />
          )}
          {activePage === 'reminders' && (
            <RemindersPage openModal={openModal} setOpenModal={setOpenModal} />
          )}
          {activePage === 'settings' && (
            <SettingsPage />
          )}
        </>
      )}
    </AppLayout>
  );
}
