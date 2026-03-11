import { BookOpen, Calculator, Beaker, Globe, Languages, ShieldCheck, PenTool, Zap, Activity, Atom, Microscope, ScrollText } from 'lucide-react';
import React from 'react';

export const STAGES_DATA = {
  primary: {
    label: "المرحلة الابتدائية",
    grades: ["الصف الأول", "الصف الثاني", "الصف الثالث", "الصف الرابع", "الصف الخامس", "الصف السادس"],
    subjects: [
      { id: 'ar_p', name: "اللغة العربية", icon: "PenTool", color: "bg-blue-500", desc: "تأسيس القراءة والكتابة" },
      { id: 'ma_p', name: "الرياضيات", icon: "Calculator", color: "bg-green-500", desc: "أساسيات الحساب والعمليات" },
      { id: 'en_p', name: "اللغة الإنجليزية", icon: "Languages", color: "bg-purple-500", desc: "English for Kids" },
      { id: 'is_p', name: "التربية الإسلامية", icon: "ShieldCheck", color: "bg-emerald-500", desc: "القرآن والسيرة النبوية" },
      { id: 'sc_p', name: "العلوم", icon: "Beaker", color: "bg-orange-500", desc: "اكتشاف الطبيعة من حولنا" },
    ]
  },
  intermediate: {
    label: "المرحلة المتوسطة",
    grades: ["الصف الأول متوسط", "الصف الثاني متوسط", "الصف الثالث متوسط"],
    subjects: [
      { id: 'ar_i', name: "اللغة العربية", icon: "PenTool", color: "bg-blue-600", desc: "القواعد والنحو والصرف" },
      { id: 'ma_i', name: "الرياضيات", icon: "Calculator", color: "bg-green-600", desc: "الجبر والهندسة المستوية" },
      { id: 'en_i', name: "اللغة الإنجليزية", icon: "Languages", color: "bg-purple-600", desc: "Intermediate Level English" },
      { id: 'sc_i', name: "العلوم العامة", icon: "Microscope", color: "bg-orange-600", desc: "مبادئ الفيزياء والكيمياء" },
      { id: 'hi_i', name: "الدراسات الاجتماعية", icon: "Globe", color: "bg-red-600", desc: "التاريخ والجغرافيا" },
      { id: 'co_i', name: "الحاسوب", icon: "Zap", color: "bg-slate-600", desc: "مبادئ تقنية المعلومات" },
    ]
  },
  secondary: {
    label: "المرحلة الثانوية",
    grades: ["الصف الأول ثانوي", "الصف الثاني ثانوي", "الصف الثالث ثانوي"],
    subjects: [
      { id: 'ar_s', name: "اللغة العربية", icon: "PenTool", color: "bg-blue-700", desc: "الأدب والبلاغة والنقد" },
      { id: 'ma_s', name: "الرياضيات المتخصصة", icon: "Calculator", color: "bg-green-700", desc: "التفاضل والتكامل والمصفوفات" },
      { id: 'ph_s', name: "الفيزياء", icon: "Atom", color: "bg-indigo-700", desc: "الميكانيكا والكهرباء والذرية" },
      { id: 'ch_s', name: "الكيمياء", icon: "Beaker", color: "bg-pink-700", desc: "الكيمياء العضوية وغير العضوية" },
      { id: 'bi_s', name: "الأحياء", icon: "Activity", color: "bg-emerald-700", desc: "علم الخلية والوراثة والبيئة" },
      { id: 'en_s', name: "اللغة الإنجليزية", icon: "Languages", color: "bg-purple-700", desc: "Advanced English Literature" },
      { id: 'hi_s', name: "التاريخ المعاصر", icon: "ScrollText", color: "bg-amber-700", desc: "تاريخ العالم والشرق الأوسط" },
    ]
  }
};

// Unified /university structure
export const MOCK_UNI_DB = {
  "university": {
    "hub": {
      "1_doctor": {
        "students": {
          "stu_123": { "student_id": "2025001", "full_name": "مبارك عزوز", "email": "m@edu.com", "university_id": "1", "type_ver": "invited" }
        }
      }
    },
    "edu/univ/universities_list": {
      "1": {
        "university_id": "1",
        "university_name": "جامعة البطانة",
        "colleges": {
          "doctor": { 
            "college_id": "doctor", 
            "name_college": "كلية الطب", 
            "department": { 
              "general": { "department_id": "general", "department_name": "طب عام" } 
            } 
          }
        }
      }
    },
    "universities_semesters": {
      "1_doctor_general": {
        "semesters": [
          { "id": 1, "status": "active", "start_date": "2025-01-01" }
        ]
      }
    }
  }
};