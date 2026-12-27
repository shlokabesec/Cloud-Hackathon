import type { WorkloadInput } from "./types";

export interface WorkloadTemplate {
  id: string;
  label: string;
  badge: string;
  tagline: string;
  workload: WorkloadInput;
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    label: "College ERP",
    badge: "Campus",
    tagline: "Morning attendance & lecture-hour bursts with campus residency.",
    workload: {
      name: "ABES Campus ERP",
      description:
        "Attendance, timetable, internal marks, and exam notices used by students and faculty throughout the college day.",
      users: 800,
      hourlyRps: [
        12, 8, 6, 5, 7, 14, 38, 120, 310, 420, 390, 360,
        290, 340, 375, 315, 220, 140, 95, 80, 68, 52, 30, 18,
      ],
      storageGb: 350,
      dataOutGb: 480,
      requiresOsControl: false,
      mustStayOnCampus: true,
      sharedConsortium: false,
      preferredIaasTier: "auto",
    },
  },
  {
    id: "food-delivery",
    label: "Food Delivery",
    badge: "Consumer",
    tagline: "Sharp lunch and dinner ordering spikes for a campus startup.",
    workload: {
      name: "Ghaziabad FoodExpress",
      description:
        "Hyperlocal tiffin and canteen delivery startup incubated at ABES, peaking sharply around 1 PM and 8:30 PM.",
      users: 2400,
      hourlyRps: [
        28, 16, 10, 8, 12, 24, 48, 86, 125, 160, 210, 480,
        690, 610, 290, 175, 215, 310, 560, 820, 740, 430, 185, 72,
      ],
      storageGb: 180,
      dataOutGb: 620,
      requiresOsControl: false,
      mustStayOnCampus: false,
      sharedConsortium: false,
      preferredIaasTier: "auto",
    },
  },
  {
    id: "hackathon-portal",
    label: "Hackathon Portal",
    badge: "Event",
    tagline: "Custom container runtime with extreme deadline surge.",
    workload: {
      name: "ABES Hackathon Portal 2026",
      description:
        "Submission platform and live judging API with extreme traffic surges at problem release (10 AM) and final hour.",
      users: 1500,
      hourlyRps: [
        55, 42, 35, 28, 22, 26, 40, 75, 190, 460, 780, 520,
        340, 290, 260, 280, 310, 380, 490, 620, 840, 910, 320, 110,
      ],
      storageGb: 520,
      dataOutGb: 850,
      requiresOsControl: true,
      mustStayOnCampus: false,
      sharedConsortium: false,
      preferredIaasTier: "auto",
    },
  },
  {
    id: "research-archive",
    label: "Research Archive",
    badge: "Steady",
    tagline: "Predictable 24×7 lab dataset repository on campus.",
    workload: {
      name: "Dept. Research Archive",
      description:
        "Shared imaging datasets and simulation checkpoints needing root-level Linux tooling and steady throughput.",
      users: 250,
      hourlyRps: [
        95, 92, 88, 86, 90, 102, 118, 130, 142, 150, 148, 140,
        136, 145, 152, 149, 138, 128, 120, 115, 110, 104, 100, 96,
      ],
      storageGb: 2500,
      dataOutGb: 300,
      requiresOsControl: true,
      mustStayOnCampus: true,
      sharedConsortium: false,
      preferredIaasTier: "auto",
    },
  },
  {
    id: "university-lms",
    label: "AKTU Consortium LMS",
    badge: "Shared",
    tagline: "Inter-college shared portal suited to Community Cloud.",
    workload: {
      name: "AKTU Shared Lab LMS",
      description:
        "Joint lab manual and viva portal operated across affiliated engineering colleges with shared governance.",
      users: 320,
      hourlyRps: [
        20, 14, 10, 10, 12, 22, 55, 110, 210, 260, 250, 220,
        175, 215, 240, 225, 165, 110, 88, 95, 84, 62, 38, 24,
      ],
      storageGb: 240,
      dataOutGb: 310,
      requiresOsControl: false,
      mustStayOnCampus: false,
      sharedConsortium: true,
      preferredIaasTier: "auto",
    },
  },
];
