import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  MessageCircle,
  Settings,
  Stethoscope,
  Users,
} from "lucide-react";
import type { NavigationItem } from "@/types/navigation";
import type { UserRole } from "@/types/user";

export const navigationByRole: Record<UserRole, NavigationItem[]> = {
  admin: [
    { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/manajemen-pengguna", icon: Users, label: "Manajemen Pengguna" },
    { href: "/learning-material", icon: BookOpen, label: "Learning Material" },
    {
      href: "/case-studies",
      icon: ClipboardList,
      label: "Case Based Learning",
    },
    {
      href: "/stunting-screening",
      icon: Stethoscope,
      label: "Stunting Screening",
    },
    { href: "/discussion", icon: MessageCircle, label: "Discussion" },
    {
      href: "/family-empowerment",
      icon: HeartHandshake,
      label: "Family Empowerment",
    },
    {
      href: "/learning-assessment",
      icon: GraduationCap,
      label: "Learning Assessment",
    },
    { href: "/pengaturan", icon: Settings, label: "Pengaturan" },
  ],
  dosen: [
    { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/learning-material", icon: BookOpen, label: "Learning Material" },
    {
      href: "/case-studies",
      icon: ClipboardList,
      label: "Case Based Learning",
    },
    {
      href: "/screening-monitoring",
      icon: Activity,
      label: "Screening Monitoring",
    },
    { href: "/discussion-room", icon: MessageCircle, label: "Discussion Room" },
    {
      href: "/family-empowerment",
      icon: HeartHandshake,
      label: "Family Empowerment",
    },
    {
      href: "/assessment-management",
      icon: ClipboardCheck,
      label: "Assessment Management",
    },
    {
      href: "/student-evaluation",
      icon: BarChart3,
      label: "Student Evaluation",
    },
    { href: "/pengaturan", icon: Settings, label: "Pengaturan" },
  ],
  mahasiswa: [
    { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/learning-material", icon: BookOpen, label: "Learning Material" },
    {
      href: "/case-studies",
      icon: ClipboardList,
      label: "Case Based Learning",
    },
    {
      href: "/stunting-screening",
      icon: Stethoscope,
      label: "Stunting Screening",
    },
    { href: "/discussion-room", icon: MessageCircle, label: "Discussion Room" },
    {
      href: "/family-empowerment",
      icon: HeartHandshake,
      label: "Family Empowerment",
    },
    {
      href: "/my-assessment",
      icon: ClipboardCheck,
      label: "My Assessment",
    },
    {
      href: "/learning-progress",
      icon: BarChart3,
      label: "Learning Progress",
    },
    { href: "/pengaturan", icon: Settings, label: "Pengaturan" },
  ],
};

const allNavigationItems = Object.values(navigationByRole).flat();

export function getNavigationItemByHref(href: string) {
  return allNavigationItems.find((item) => item.href === href);
}

export function getNavigationSections() {
  return [...new Set(allNavigationItems.map(({ href }) => href.slice(1)))];
}
