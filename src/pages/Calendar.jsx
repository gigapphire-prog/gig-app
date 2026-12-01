import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { Calendar as CalendarIcon, Plus, ChevronLeft, ChevronRight, List, Grid } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageHeader from '@/components/common/PageHeader';
import EventForm from '@/components/calendar/EventForm';
import MonthView from '@/components/calendar/MonthView';
import WeekView from '@/components/calendar/WeekView';
import ListView from '@/components/calendar/ListView';
import GoogleCalendarSync from '@/components/calendar/GoogleCalendarSync';

export default function Calendar() {
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [view, setView] = useState('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  const queryClient = useQueryClient();

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['calendarevents'],
    queryFn: () => base44.entities.CalendarEvent.list('-start_date')
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.CalendarEvent.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendarevents'] });
      setShowForm(false);
      setSelectedDate(null);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CalendarEvent.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendarevents'] });
      setEditingEvent(null);
      setShowForm(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.CalendarEvent.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['calendarevents'] })
  });

  const handleSave = (data) => {
    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDateClick = (date) => {
    setSelectedDate(date);
    setShowForm(true);
  };

  const handleEventClick = (event) => {
    setEditingEvent(event);
    setShowForm(true);
  };

  const previousPeriod = () => {
    const newDate = new Date(currentDate);
    if (view === 'month') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else if (view === 'week') {
      newDate.setDate(newDate.getDate() - 7);
    } else if (view === 'year') {
      newDate.setFullYear(newDate.getFullYear() - 1);
    }
    setCurrentDate(newDate);
  };

  const nextPeriod = () => {
    const newDate = new Date(currentDate);
    if (view === 'month') {
      newDate.setMonth(newDate.getMonth() + 1);
    } else if (view === 'week') {
      newDate.setDate(newDate.getDate() + 7);
    } else if (view === 'year') {
      newDate.setFullYear(newDate.getFullYear() + 1);
    }
    setCurrentDate(newDate);
  };

  const today = () => {
    setCurrentDate(new Date());
  };

  const getDateLabel = () => {
    if (view === 'month') {
      return currentDate.toLocaleDateString('en', { month: 'long', year: 'numeric' });
    } else if (view === 'week') {
      const start = new Date(currentDate);
      start.setDate(start.getDate() - start.getDay());
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      return `${start.toLocaleDateString('en', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    } else if (view === 'year') {
      return currentDate.getFullYear().toString();
    }
    return '';
  };

  const upcomingEvents = events
    .filter(e => new Date(e.start_date) >= new Date())
    .sort((a, b) => new Date(a.start_date) - new Date(b.start_date))
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Calendar"
          subtitle="Manage events, reminders, and important dates"
          icon={CalendarIcon}
        />

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6"
        >
          <div className="flex items-center gap-3">
            <Button onClick={previousPeriod} variant="outline" size="sm" className="border-white/10">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button onClick={today} variant="outline" size="sm" className="border-white/10">
              Today
            </Button>
            <Button onClick={nextPeriod} variant="outline" size="sm" className="border-white/10">
              <ChevronRight className="w-4 h-4" />
            </Button>
            <span className="text-lg font-semibold text-white min-w-[200px] text-center">
              {getDateLabel()}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Tabs value={view} onValueChange={setView}>
              <TabsList className="bg-white/5">
                <TabsTrigger value="month">Month</TabsTrigger>
                <TabsTrigger value="week">Week</TabsTrigger>
                <TabsTrigger value="list">List</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button onClick={() => setShowForm(true)} className="bg-orange-500 hover:bg-orange-600 gap-2">
              <Plus className="w-4 h-4" />
              Add Event
            </Button>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Calendar View */}
          <div className="lg:col-span-3">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              {view === 'month' && (
                <MonthView
                  events={events}
                  currentDate={currentDate}
                  onDateClick={handleDateClick}
                  onEventClick={handleEventClick}
                />
              )}
              {view === 'week' && (
                <WeekView
                  events={events}
                  currentDate={currentDate}
                  onEventClick={handleEventClick}
                />
              )}
              {view === 'list' && (
                <ListView
                  events={events}
                  onEventClick={handleEventClick}
                  onEventDelete={(id) => deleteMutation.mutate(id)}
                />
              )}
            </motion.div>
          </div>

          {/* Sidebar - Upcoming Events & Sync */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            {/* Google Calendar Sync */}
            <GoogleCalendarSync />

            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-4 flex items-center gap-2">
                <CalendarIcon className="w-4 h-4" />
                Upcoming Events
              </h3>
              <div className="space-y-3">
                {upcomingEvents.length === 0 ? (
                  <p className="text-sm text-gray-500">No upcoming events</p>
                ) : (
                  upcomingEvents.map((event, idx) => (
                    <div
                      key={idx}
                      onClick={() => handleEventClick(event)}
                      className="p-3 bg-white/5 rounded-lg border border-white/10 hover:border-orange-500/50 cursor-pointer transition-all"
                    >
                      <h4 className="text-sm font-medium text-white mb-1">{event.title}</h4>
                      <p className="text-xs text-gray-400">
                        {new Date(event.start_date).toLocaleDateString('en', { 
                          month: 'short', 
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Stats */}
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-4">Statistics</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Total Events</span>
                  <span className="text-sm font-medium text-white">{events.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">This Month</span>
                  <span className="text-sm font-medium text-white">
                    {events.filter(e => {
                      const date = new Date(e.start_date);
                      return date.getMonth() === new Date().getMonth() && 
                             date.getFullYear() === new Date().getFullYear();
                    }).length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">With Reminder</span>
                  <span className="text-sm font-medium text-white">
                    {events.filter(e => e.reminder).length}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Form Modal */}
        {showForm && (
          <EventForm
            event={editingEvent}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingEvent(null);
              setSelectedDate(null);
            }}
            defaultDate={selectedDate}
          />
        )}
      </div>
    </div>
  );
}