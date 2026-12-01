import { Award, Briefcase, FlaskConical, GraduationCap, Lightbulb, Presentation, type LucideIcon } from 'lucide-react';
import type { ResumeSection } from '@nezarat/shared';

export const SECTION_ICONS: Record<ResumeSection, LucideIcon> = {
  education: GraduationCap, publications: Award, researchProjects: FlaskConical, teachingExperience: Presentation, executiveExperience: Briefcase, patents: Lightbulb,
};
export const SECTION_HINTS: Record<ResumeSection, string> = {
  education: 'مدارک دانشگاهی از کارشناسی به بعد',
  publications: 'مقالات، کتاب‌ها و فصل‌های کتاب',
  researchProjects: 'طرح‌های پژوهشی اجراشده یا در حال اجرا',
  teachingExperience: 'دروس تدریس‌شده در دانشگاه‌ها و مؤسسات',
  executiveExperience: 'سمت‌ها و مسئولیت‌های اجرایی',
  patents: 'اختراعات ثبت‌شده',
};
