import React from "react";
import { getCurrentUser } from "@/actions/user";
import PageHeader from "@/components/reusable";
import {
  getAvailability,
  getInterviewerAppointments,
  getInterviewerStats,
  //getWithdrawalHistory,
} from "@/actions/dashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wallet, ClipboardList, Clock } from "lucide-react";
import AppointmentsSection from "./_components/AppointmentsSection";
import AvailabilitySection from "./_components/AvailabilitySection";
import EarningsSection from "./_components/EarningsSection";

const InterviewerDashboardpage = async () => {
  const dbUser = await getCurrentUser();

  const [availability, appointments, stats] = //withdrawalHistory]
    await Promise.all([
      getAvailability(),
      getInterviewerAppointments(),
      getInterviewerStats(),

      // Assignment
      //getWithdrawalHistory(),
    ]);
  console.log("availability =", availability);
  console.log(dbUser.email);
  return (
    <main className="min-h-screen bg-black">
      {/* Page header */}
      <PageHeader
        label="Interviewer dashboard"
        gray="Welcome back,"
        gold={dbUser.name?.split(" ")[0] ?? "Interviewer"}
        description={
          dbUser.title && dbUser.company
            ? `${dbUser.title} · ${dbUser.company}`
            : undefined
        }
        right={
          <div>
            <p className="text-xs text-stone-600">Credit balance</p>
            <p className="font-serif text-3xl leading-none bg-linear-to-br from-amber-300 to-amber-500 bg-clip-text text-transparent text-right">
              {stats?.creditBalance ?? 0}
            </p>
          </div>
        }
      />

      {/* Tabbed content */}
      <div className="max-w-6xl mx-auto px-8 py-10">
        <Tabs defaultValue="earnings">
          <TabsList className="bg-[#0f0f11] border border-white/10 mb-8 w-full">
            <TabsTrigger value="earnings" className="p-5">
              <Wallet size={16} className="text-amber-400" /> Earnings
            </TabsTrigger>
            <TabsTrigger value="appointments" className="p-5">
              <ClipboardList size={18} className="text-amber-400" />{" "}
              Appointments
            </TabsTrigger>
            <TabsTrigger value="availability" className="p-5">
              <Clock size={18} className="text-amber-400" /> Availability
            </TabsTrigger>
          </TabsList>
          <TabsContent value="appointments">
            <AppointmentsSection appointments={appointments} />
          </TabsContent>

          <TabsContent value="availability">
            <AvailabilitySection initial={availability} />
          </TabsContent>
          <TabsContent value="earnings">
            <EarningsSection stats={stats} />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
};

export default InterviewerDashboardpage;
