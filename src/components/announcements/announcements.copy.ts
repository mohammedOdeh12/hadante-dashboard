export interface AnnouncementsCopy {
  title: string;
  subtitle: string;
  addButton: string;
  empty: string;
  allClasses: string;
  pinnedBadge: string;
  stats: {
    total: string;
    pinned: string;
    urgent: string;
    eventsAndHolidays: string;
  };
  filters: {
    searchPlaceholder: string;
    allTypes: string;
    allAnnouncements: string;
    generalAllNursery: string;
    pinnedOnly: string;
  };
  actions: {
    pin: string;
    pinTitle: string;
    unpin: string;
    viewDetails: string;
    edit: string;
    delete: string;
    close: string;
    cancel: string;
    dismiss: string;
  };
  details: {
    publishedPrefix: string;
  };
  deleteDialog: {
    title: string;
    description: (announcementTitle: string) => string;
  };
  form: {
    createTitle: string;
    editTitle: string;
    typeLabel: string;
    audienceLabel: string;
    allNurseryClasses: string;
    titleLabel: string;
    titlePlaceholder: string;
    contentLabel: string;
    contentPlaceholder: string;
    pinToTop: string;
    saveChanges: string;
    publish: string;
    errors: {
      titleRequired: string;
      contentRequired: string;
      save: string;
    };
  };
  errors: {
    togglePin: string;
    delete: string;
  };
}

export const announcementsCopy: Record<"ar" | "en", AnnouncementsCopy> = {
  ar: {
    title: "الإعلانات",
    subtitle:
      "نشر الإعلانات العامة، الفعاليات، العطل الرسمية والتنبيهات العاجلة لجميع الأهالي أو لصف محدد",
    addButton: "إضافة إعلان",
    empty: "لا توجد إعلانات مطابقة",
    allClasses: "جميع الصفوف",
    pinnedBadge: "مثبت",
    stats: {
      total: "إجمالي الإعلانات",
      pinned: "مثبتة بالأعلى",
      urgent: "تنبيهات عاجلة",
      eventsAndHolidays: "فعاليات وعطل",
    },
    filters: {
      searchPlaceholder: "ابحث بالعنوان، نص الإعلان، أو اسم الصف...",
      allTypes: "جميع التصنيفات",
      allAnnouncements: "جميع الإعلانات",
      generalAllNursery: "عامة (لكل الحضانة)",
      pinnedOnly: "المثبتة فقط",
    },
    actions: {
      pin: "تثبيت",
      pinTitle: "تثبيت الإعلان",
      unpin: "إلغاء التثبيت",
      viewDetails: "عرض التفاصيل",
      edit: "تعديل",
      delete: "حذف",
      close: "إغلاق",
      cancel: "إلغاء",
      dismiss: "إغلاق",
    },
    details: {
      publishedPrefix: "تاريخ النشر: ",
    },
    deleteDialog: {
      title: "حذف الإعلان",
      description: (announcementTitle) =>
        `هل أنت متأكد من حذف الإعلان "${announcementTitle}"؟`,
    },
    form: {
      createTitle: "إضافة إعلان جديد",
      editTitle: "تعديل الإعلان",
      typeLabel: "تصنيف الإعلان",
      audienceLabel: "الفئة المستهدفة",
      allNurseryClasses: "جميع صفوف الحضانة",
      titleLabel: "عنوان الإعلان",
      titlePlaceholder: "مثال: إعلان عن عطلة رسمية يوم الخميس",
      contentLabel: "نص وتفاصيل الإعلان",
      contentPlaceholder: "اكتب تفاصيل الإعلان كاملة للأهالي...",
      pinToTop: "تثبيت الإعلان في أعلى القائمة",
      saveChanges: "حفظ التعديلات",
      publish: "نشر الإعلان",
      errors: {
        titleRequired: "عنوان الإعلان مطلوب",
        contentRequired: "نص الإعلان مطلوب",
        save: "تعذر حفظ الإعلان",
      },
    },
    errors: {
      togglePin: "تعذر تحديث حالة التثبيت",
      delete: "تعذر حذف الإعلان",
    },
  },
  en: {
    title: "Announcements",
    subtitle:
      "Publish general notices, events, holidays, and urgent alerts for all parents or a specific class",
    addButton: "Add Announcement",
    empty: "No announcements found",
    allClasses: "All Classes",
    pinnedBadge: "Pinned",
    stats: {
      total: "Total Announcements",
      pinned: "Pinned",
      urgent: "Urgent Alerts",
      eventsAndHolidays: "Events & Holidays",
    },
    filters: {
      searchPlaceholder: "Search by title, content, or class...",
      allTypes: "All types",
      allAnnouncements: "All announcements",
      generalAllNursery: "General (All nursery)",
      pinnedOnly: "Pinned only",
    },
    actions: {
      pin: "Pin",
      pinTitle: "Pin",
      unpin: "Unpin",
      viewDetails: "View Details",
      edit: "Edit",
      delete: "Delete",
      close: "Close",
      cancel: "Cancel",
      dismiss: "Dismiss",
    },
    details: {
      publishedPrefix: "Published: ",
    },
    deleteDialog: {
      title: "Delete Announcement",
      description: (announcementTitle) =>
        `Are you sure you want to delete "${announcementTitle}"?`,
    },
    form: {
      createTitle: "Add Announcement",
      editTitle: "Edit Announcement",
      typeLabel: "Type",
      audienceLabel: "Audience",
      allNurseryClasses: "All Nursery Classes",
      titleLabel: "Title",
      titlePlaceholder: "e.g. Official holiday on Thursday",
      contentLabel: "Content",
      contentPlaceholder: "Write the full announcement details...",
      pinToTop: "Pin to top",
      saveChanges: "Save Changes",
      publish: "Publish",
      errors: {
        titleRequired: "Announcement title is required",
        contentRequired: "Announcement content is required",
        save: "Failed to save announcement",
      },
    },
    errors: {
      togglePin: "Failed to update pin status",
      delete: "Failed to delete announcement",
    },
  },
};
