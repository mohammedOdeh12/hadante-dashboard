export interface AttendanceCopy {
  title: string;
  subtitle: string;
  addButton: string;
  modes: {
    daily: string;
    log: string;
  };
  stats: {
    total: string;
    present: string;
    late: string;
    absentOrExcused: string;
    unrecorded: string;
  };
  filters: {
    searchPlaceholder: string;
    previousDay: string;
    nextDay: string;
    today: string;
    allDates: string;
    allClasses: string;
    allStatuses: string;
    unrecorded: string;
  };
  empty: {
    daily: string;
    log: string;
  };
  table: {
    child: string;
    classroom: string;
    date: string;
    status: string;
    checkIn: string;
    checkOut: string;
    notes: string;
    actions: string;
    noClassroom: string;
    unrecorded: string;
  };
  actions: {
    record: string;
    quickCheckOut: string;
    edit: string;
    delete: string;
    close: string;
    cancel: string;
    dismiss: string;
  };
  deleteDialog: {
    title: string;
    description: (childName: string, date: string) => string;
  };
  form: {
    createTitle: string;
    editTitle: string;
    childLabel: string;
    childReadOnlyLabel: string;
    childPlaceholder: string;
    dateLabel: string;
    statusLabel: string;
    checkInLabel: string;
    checkOutLabel: string;
    nowButton: string;
    notesLabel: string;
    notesPlaceholder: string;
    saveChanges: string;
    saveRecord: string;
    errors: {
      childRequired: string;
      dateRequired: string;
      invalidTimes: string;
      save: string;
    };
  };
  errors: {
    quickStatus: string;
    quickCheckOut: string;
    delete: string;
  };
}

export const attendanceCopy: Record<"ar" | "en", AttendanceCopy> = {
  ar: {
    title: "الحضور والغياب",
    subtitle:
      "تحضير الأطفال اليومي بسرعة ومتابعة أوقات الحضور والانصراف وسجل الغياب",
    addButton: "تسجيل حضور",
    modes: {
      daily: "كشف اليوم",
      log: "السجل",
    },
    stats: {
      total: "إجمالي السجلات",
      present: "حاضر",
      late: "متأخر",
      absentOrExcused: "غائب / بعذر",
      unrecorded: "غير مسجّل",
    },
    filters: {
      searchPlaceholder: "ابحث باسم الطفل، الصف، أو الملاحظات...",
      previousDay: "اليوم السابق",
      nextDay: "اليوم التالي",
      today: "اليوم",
      allDates: "كل التواريخ",
      allClasses: "جميع الصفوف",
      allStatuses: "جميع الحالات",
      unrecorded: "غير مسجّل",
    },
    empty: {
      daily: "لا يوجد أطفال مطابقون للبحث أو الفلتر",
      log: "لا توجد سجلات حضور مطابقة",
    },
    table: {
      child: "الطفل",
      classroom: "الصف",
      date: "التاريخ",
      status: "الحالة",
      checkIn: "وقت الحضور",
      checkOut: "وقت الانصراف",
      notes: "ملاحظات",
      actions: "الإجراءات",
      noClassroom: "بدون صف",
      unrecorded: "غير مسجّل",
    },
    actions: {
      record: "تسجيل حضور",
      quickCheckOut: "تسجيل انصراف الآن",
      edit: "تعديل",
      delete: "حذف",
      close: "إغلاق",
      cancel: "إلغاء",
      dismiss: "إغلاق",
    },
    deleteDialog: {
      title: "حذف سجل الحضور",
      description: (childName, date) =>
        `هل أنت متأكد من حذف سجل حضور "${childName}" بتاريخ (${date})؟`,
    },
    form: {
      createTitle: "تسجيل حضور / غياب",
      editTitle: "تعديل سجل الحضور",
      childLabel: "الطفل",
      childReadOnlyLabel: "الطفل (غير قابل للتغيير)",
      childPlaceholder: "اختر الطفل...",
      dateLabel: "التاريخ",
      statusLabel: "الحالة",
      checkInLabel: "وقت الحضور",
      checkOutLabel: "وقت الانصراف",
      nowButton: "الآن",
      notesLabel: "ملاحظات (اختياري)",
      notesPlaceholder: "مثال: تأخر بسبب موعد طبيب، أو استلام من قِبل الجد...",
      saveChanges: "حفظ التعديلات",
      saveRecord: "حفظ السجل",
      errors: {
        childRequired: "يرجى اختيار الطفل",
        dateRequired: "يرجى تحديد التاريخ",
        invalidTimes: "وقت الحضور يجب أن يكون قبل وقت الانصراف",
        save: "تعذر حفظ سجل الحضور",
      },
    },
    errors: {
      quickStatus: "تعذر تسجيل حالة الحضور",
      quickCheckOut: "تعذر تسجيل وقت الانصراف",
      delete: "تعذر حذف سجل الحضور",
    },
  },
  en: {
    title: "Attendance",
    subtitle:
      "Take daily roll call and track check-in/out times and absence records",
    addButton: "Record Attendance",
    modes: {
      daily: "Daily Sheet",
      log: "Records Log",
    },
    stats: {
      total: "Total Records",
      present: "Present",
      late: "Late",
      absentOrExcused: "Absent / Excused",
      unrecorded: "Unrecorded",
    },
    filters: {
      searchPlaceholder: "Search by child, class, or notes...",
      previousDay: "Previous day",
      nextDay: "Next day",
      today: "Today",
      allDates: "All dates",
      allClasses: "All classes",
      allStatuses: "All statuses",
      unrecorded: "Unrecorded",
    },
    empty: {
      daily: "No matching children found",
      log: "No attendance records found",
    },
    table: {
      child: "Child",
      classroom: "Class",
      date: "Date",
      status: "Status",
      checkIn: "Check-in",
      checkOut: "Check-out",
      notes: "Notes",
      actions: "Actions",
      noClassroom: "No class",
      unrecorded: "Unrecorded",
    },
    actions: {
      record: "Record",
      quickCheckOut: "Check out now",
      edit: "Edit",
      delete: "Delete",
      close: "Close",
      cancel: "Cancel",
      dismiss: "Dismiss",
    },
    deleteDialog: {
      title: "Delete Attendance Record",
      description: (childName, date) =>
        `Are you sure you want to delete the attendance record for "${childName}" on (${date})?`,
    },
    form: {
      createTitle: "Record Attendance",
      editTitle: "Edit Attendance",
      childLabel: "Child",
      childReadOnlyLabel: "Child (read-only)",
      childPlaceholder: "Select child...",
      dateLabel: "Date",
      statusLabel: "Status",
      checkInLabel: "Check-in Time",
      checkOutLabel: "Check-out Time",
      nowButton: "Now",
      notesLabel: "Notes (optional)",
      notesPlaceholder: "e.g. Late due to doctor visit...",
      saveChanges: "Save Changes",
      saveRecord: "Save Record",
      errors: {
        childRequired: "Please select a child",
        dateRequired: "Please select a date",
        invalidTimes: "Check-in time must be before check-out time",
        save: "Failed to save attendance record",
      },
    },
    errors: {
      quickStatus: "Failed to save attendance status",
      quickCheckOut: "Failed to record check-out time",
      delete: "Failed to delete attendance record",
    },
  },
};
