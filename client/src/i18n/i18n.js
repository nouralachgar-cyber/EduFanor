import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import adminResources from './adminResources';

const resources = {
  ar: {
    translation: {
      nav: {
        brand: "EduFanor",
        tagline: "منصة الإسعافات الأولية",
        dashboard: "لوحة التحكم",
        myCourses: "مساقاتي",
        aiTutor: "المساعد الذكي",
        login: "تسجيل الدخول",
        getStarted: "ابدأ الآن",
        profile: "الملف الشخصي",
        settings: "الإعدادات",
        logout: "تسجيل الخروج",
        progress: "التقدّم",
        quizzes: "الاختبارات",
        home: "الرئيسية",
        admin: "لوحة الإدارة",
        studentNavigation: "تنقل الطالب",
        toggleTheme: "تبديل المظهر",
        toggleLanguage: "تبديل اللغة",
        toggleMenu: "فتح أو إغلاق القائمة"
      },
      common: {
        lessons: "دروس",
        minutes: "دقائق",
        level: "المستوى",
        comingSoon: "قريباً",
        skipToContent: "انتقل إلى المحتوى الرئيسي"
      },
      error: {
        title: "حدث خطأ غير متوقع",
        desc: "وقع خلل غير متوقع. حاول إعادة المحاولة.",
        retry: "إعادة المحاولة"
      },
      notFound: {
        title: "الصفحة غير موجودة",
        desc: "الصفحة التي تبحث عنها غير متوفرة أو تم نقلها.",
        backHome: "العودة إلى لوحة التحكم"
      },
auth: {
        loginTitle: "تسجيل الدخول",
        loginSubtitle: "أدخل بياناتك لمتابعة مسارك التعليمي في الإسعافات الأولية",
        registerTitle: "إنشاء حساب جديد",
        registerSubtitle: "انضم إلى EduFanor وابدأ مسارك في تعلّم الإسعافات الأولية",
        name: "الاسم الكامل",
        namePlaceholder: "مثال: نورة لجار",
        email: "البريد الإلكتروني",
        emailPlaceholder: "name@example.com",
        password: "كلمة المرور",
        passwordPlaceholder: "••••••••",
        showPassword: "إظهار كلمة المرور",
        hidePassword: "إخفاء كلمة المرور",
        loginBtn: "دخول",
        registerBtn: "إنشاء الحساب",
        loggingIn: "جارٍ التحقق...",
        invalidCredentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
        accountSuspended: "هذا الحساب موقوف. تواصل مع إدارة المنصة.",
        networkError: "تعذر الاتصال بخادم EduFnor. تحقق من اتصالك وحاول مرة أخرى.",
        serviceUnavailable: "خدمة تسجيل الدخول غير مهيأة. يرجى التواصل مع إدارة المنصة.",
        serverError: "حدث خطأ في الخادم أثناء تسجيل الدخول. حاول مرة أخرى لاحقاً.",
        loginFailed: "تعذر تسجيل الدخول. حاول مرة أخرى.",
        registering: "جارٍ Creating account...",
        noAccount: "ليس لديك حساب؟",
        hasAccount: "لديك حساب بالفعل؟",
        signUp: "سجل الآن",
        signIn: "تسجيل الدخول",
        brandTagline: "تعلّم الإسعافات الأولية بثقة ووضوح",
        point1: "دروس تفاعلية بصياغة أكاديمية مبسطة",
        point2: "متابعة تقدّمك خطوة بخطوة",
        point3: "دليل طوارئ سريع في متناول يدك",
        resetPasswordSubject: "كلمة مرور نسيتها",
        emailRequired: "البريد الإلكتروني مطلوب",
        sending: "جاري الإرسال...",
        sendResetLink: "إرسال رابط إعادة التعيين",
        resetRequestFailed: "فشل طلب إعادة التعيين. حاول مرة أخرى.",
        passwordsDoNotMatch: "كلمتا المرور غير متطابقتين",
        passwordTooShort: "كلمة المرور يجب أن تكون 8 أحرف على الأقل",
        resetting: "جارٍ إعادة التعيين...",
        resetFailed: "فشل إعادة تعيين كلمة المرور. حاول مرة أخرى.",
        verifyOtp: "تأكيد الرمز",
        verifying: "جارٍ التحقق...",
        resendCode: "إعادة إرسال الرمز",
        resending: "جارٍ إعادة الإرسال...",
        emailDeliveryUnavailable:
          "تعذر إرسال البريد الإلكتروني في هذه البيئة. راجع طرفية الخادم للحصول على رمز التحقق.",
      },
      mission: {
        badge: "هدفنا الأسمى",
        title: "نعلمك كيف تتدخل في الوقت المناسب لإنقاذ حياة",
        desc: "هدفنا من منصة EduFanor ليس مجرد تقديم دروس نظرية، بل تمكين كل شخص عادي من اكتساب المهارات والثقة للتعامل مع الحالات الطارئة ومساعدة أي محتاج ريثما تصل فرق الإسعاف المختصة.",
        btn: "انضم إلينا وابدأ التعلم"
      },
      studentCard: {
        title: "بطاقة التعلّم",
        subtitle: "بطاقة تعريفك داخل مساحة تعلّم EduFanor",
        idLabel: "معرف الطالب:",
        statusLabel: "الحالة:",
        active: "نشط",
        guest: "زائر (غير مسجل)"
      },
      achievement: {
        sectionTitle: "إنجازك التعليمي",
        sectionSubtitle: "محفوظ في حسابك ويمكنك الرجوع إليه في أي وقت.",
        loading: "جارٍ تحميل إنجازك",
        completedStatus: "اكتملت الرحلة التعليمية",
        dashboardMessage: "تهانينا على إكمال جميع الدروس والتقييمات المنشورة.",
        reopen: "عرض الإنجاز",
        loadError: "تعذر تحميل الإنجاز الآن. تحقق من اتصالك وحاول مرة أخرى.",
        progressTitle: "واصل رحلتك التعليمية",
        progressSummary: "الدروس المكتملة: {{completed}} / {{total}} · التقييمات المجتازة: {{passed}} / {{assessments}}",
        continueLearning: "متابعة التعلّم",
        label: "اكتملت الرحلة التعليمية",
        congratulations: "تهانينا!",
        journeyCompleted: "اكتملت رحلتك التعليمية",
        graphicTitle: "إنجاز التعلّم من EduFanor",
        graphicDescription: "إنجاز تعليمي شخصي باسم {{name}}.",
        graphicMessageLine1: "لقد أتممت بنجاح جميع دروس الإسعافات الأولية المتاحة",
        graphicMessageLine2: "على EduFanor.",
        completedOn: "تاريخ الإكمال",
        disclaimer: "إنجاز تعليمي شخصي فقط، وليس مؤهلاً مهنياً.",
        footer: "EduFanor · تعلّم · استعد · استجب",
        celebrationMessage: "لقد أكملت رحلتك التعليمية مع EduFanor.",
        close: "إغلاق",
        downloadButton: "تنزيل الإنجاز",
        linkedinButton: "المشاركة على LinkedIn",
        shareMessageLabel: "رسالة مشاركة جاهزة",
        copyMessage: "نسخ رسالة المشاركة",
        linkedinImageNote: "يفتح LinkedIn نافذة مشاركة الرابط فقط. نزّل صورة PNG وأرفقها يدوياً في منشورك.",
        shareMessage: "أنا {{name}}، أكملت رحلتي التعليمية مع EduFanor! تعرّف على المنصة: {{url}}",
        downloadReady: "تم تجهيز صورة الإنجاز للتنزيل.",
        downloadError: "تعذر إنشاء صورة الإنجاز. حاول مرة أخرى.",
        linkedinOpened: "تم فتح نافذة مشاركة LinkedIn. أرفق صورة الإنجاز يدوياً بعد تنزيلها.",
        messageCopied: "تم نسخ رسالة المشاركة.",
        copyError: "تعذر نسخ الرسالة. يمكنك تحديد النص ونسخه يدوياً.",
        assessmentRequired: "اجتز التقييم المنشور لهذا الدرس قبل إكماله.",
        previousLessonRequired: "أكمل الدروس السابقة في هذا المساق أولاً.",
        lessonStartError: "تعذر التحقق من بدء الدرس. تحقق من اتصالك وحاول مرة أخرى.",
        lessonCompleteError: "تعذر حفظ تقدمك. حاول مرة أخرى.",
        serverConnectionError: "تعذر الاتصال بخادم EduFanor للتحقق من تقدمك. تحقق من اتصالك وحاول مرة أخرى.",
        goToAssessment: "افتح تقييم الدرس",
        savingProgress: "جارٍ حفظ التقدم...",
        verifyingAssessment: "جارٍ التحقق...",
        answerRecorded: "تم تسجيل إجابتك. ستظهر النتيجة بعد إرسال التقييم.",
        assessmentPassed: "اجتزت التقييم بنجاح.",
        assessmentPassingScore: "يلزم الحصول على {{score}}% لاجتياز هذا التقييم.",
        assessmentLoadError: "تعذر تحميل تقييم الدرس. تحقق من اتصالك وحاول مرة أخرى.",
        assessmentNotFound: "لم يتم العثور على تقييم منشور لهذا الدرس.",
        assessmentSubmitError: "تعذر إرسال إجاباتك والتحقق منها. حاول مرة أخرى.",
        assessmentNetworkError: "تعذر الاتصال بخادم EduFanor للتحقق من التقييم.",
        loadingAssessment: "جارٍ تحميل التقييم...",
        returnToLesson: "العودة إلى الدرس",
        quizCorrect: "إجابة صحيحة",
        quizIncorrect: "إجابة خاطئة",
        quizCorrectAnswer: "الإجابة الصحيحة",
        quizYourAnswer: "إجابتك",
        quizExplanation: "الشرح",
        quizScoreSummary: "ملخص النتيجة",
        quizScoreLine: "{{correct}} / {{total}} إجابة صحيحة",
        quizPassedTitle: "اجتزت الاختبار",
        quizFailedTitle: "اكتمل الاختبار",
        quizRetry: "إعادة الاختبار",
        quizNextQuestion: "السؤال التالي",
        quizSubmit: "إرسال التقييم",
        quizSubmitting: "جارٍ إرسال الإجابات...",
        quizAllAnswered: "لقد أجبت على جميع الأسئلة",
        quizAnswerAll: "يجب الإجابة على جميع الأسئلة.",
        quizNoQuestions: "لا توجد أسئلة في هذا الاختبار.",
        quizSaved: "تم حفظ نتيجتك في تقدمك.",
        quizNextStepUnlocked: "يمكنك الآن الانتقال إلى الخطوة التالية."
      },
      filter: {
        all: "جميع المساقات",
        cpr: "إنعاش قلبي (CPR)",
        choking: "حالات الاختناق",
        burns: "الحروق والإصابات",
        bleeding: "النزيف",
        searchPlaceholder: "ابحث عن مساق أو مهارة إسعافية..."
      },
      challenge: {
        title: "تحدي الطوارئ اليومي",
        subtitle: "اختبر سرعتك وتصرفك الصحيح في المواقف الحرجة",
        question: "ما هي أول خطوة يجب اتخاذها عند العثور على شخص فاقد للوعي ولا يتنفس؟",
        opt1: "البدء فوراً بضغطات الصدر (CPR) والاتصال بالإسعاف.",
        opt2: "إعطاؤه جرعة ماء فورية.",
        opt3: "الانتظار لمدة 10 دقائق لرؤية ما إذا كان يستفيق.",
        correctMsg: "إجابة صحيحة! الاتصال بالإسعاف والبدء بـ CPR هو التصرف السليم لإنقاذ الحياة.",
        wrongMsg: "إجابة خاطئة! التصرف الصحيح هو طلب الإسعاف والبدء فوراً بالضغطات الصدرية."
      },
      certificateCard: {
        title: "شهادة الإنجاز الرقمية",
        desc: "أكمل جميع المساقات الأساسية للحصول على شهادة معتمدة موثقة باسمك.",
        status: "قيد التقدم (0/3 مساقات مكملة)"
      },
      certificate: {
        view: "عرض الشهادة",
        claim: "الحصول على الشهادة",
        title: "شهادة إتمام",
        subtitle: "تُمنح تقديراً لإتمام مساق تعليمي في الإسعافات الأولية على EduFanor.",
        presentedTo: "تُقدَّم إلى",
        forCompleting: "لإتمام مساق",
        completedOn: "تاريخ الإتمام",
        certificateId: "رقم الشهادة",
        verifyAt: "التحقق عبر",
        download: "تنزيل الشهادة",
        print: "طباعة / حفظ PDF",
        share: "مشاركة",
        shareLinkedIn: "مشاركة على LinkedIn",
        linkCopied: "تم نسخ الرابط!",
        copyFailed: "تعذر نسخ الرابط",
        backToCourses: "العودة للمساقات",
        notCompleted: "أكمل جميع دروس هذا المساق لعرض شهادتك.",
        educationalNote: "إنجاز تعليمي شخصي — ليس مؤهلاً مهنياً أو طبياً.",
        organization: "EduFanor",
        signature: "فريق EduFanor التعليمي"
      },
      badges: {
        title: "أوسمة الإنجاز والشرف",
        subtitle: "واصل التعلّم واكتسب الأوسمة الأكاديمية مع كل خطوة تُنجزها",
        b1Title: "منقذ مبتدئ",
        b1Desc: "عند التسجيل وبدء أول درس",
        b2Title: "خبير الإنعاش",
        b2Desc: "إكمال مساق الإنعاش القلبي الرئوي",
        b3Title: "استجابة سريعة",
        b3Desc: "الحصول على درجة كاملة في الاختبار"
      },
      quickGuide: {
        title: "دليل الإسعافات السريع",
        btnText: "دليل الطوارئ السريع",
        chokingTitle: "حالة الاختناق",
        chokingDesc: "تطبيق 5 ضربات على الظهر ثم 5 ضغطات على البطن (مناورة هيمليخ).",
        cprTitle: "توقف التنفس (CPR)",
        cprDesc: "الضغط المتواصل على منتصف الصدر بمعدل 100-120 ضغطة في الدقيقة.",
        burnsTitle: "الحروق البسيطة",
        burnsDesc: "تبريد مكان الحرق بالماء الجاري الفاتر لمدة 10 إلى 15 دقيقة."
      },
      profilePage: {
        title: "الملف الشخصي",
        subtitle: "قم بتحديث معلوماتك الشخصية واختيار الأفتار المفضل لديك",
        chooseAvatar: "اختر أفتار لطيف لملفك الشخصي",
        fullName: "الاسم الكامل",
        email: "البريد الإلكتروني",
        bio: "نبذة عنك",
        bioPlaceholder: "اكتب نبذة قصيرة عن اهتماماتك في تعلم الإسعافات الأولية...",
        saveBtn: "حفظ التغيرات",
        successMsg: "تم تحديث بيانات الملف الشخصي بنجاح!",
        previewLabel: "معاينة البطاقة",
        studentFallback: "طالب أكاديمي"
      },
      settingsPage: {
        eyebrow: "إعدادات الطالب",
        title: "الإعدادات",
        subtitle: "خصّص تجربتك التعليمية في EduFanor: اللغة، المظهر، وحسابك في مكان واحد.",
        sectionsLabel: "أقسام الإعدادات",
        sections: {
          general: "عام",
          learning: "التعلّم",
          accessibility: "إمكانية الوصول",
          account: "الحساب",
          about: "عن المنصة"
        },
        general: {
          title: "التفضيلات العامة",
          desc: "اللغة والمظهر الأساسيان لواجهة EduFanor.",
          languageTitle: "لغة الواجهة",
          languageDesc: "تتحدث الواجهة والمحتوى التعليمي فوراً عند تغيير اللغة.",
          arabic: "العربية",
          english: "English",
          appearanceTitle: "المظهر",
          appearanceDesc: "اختر الوضع الفاتح أو الداكن. يُحفظ اختيارك في هذا المتصفح.",
          light: "فاتح",
          dark: "داكن"
        },
        learning: {
          title: "التعلّم",
          desc: "الوصول السريع إلى مساحتك التعليمية والإعدادات المدعومة.",
          contentLanguageTitle: "لغة المحتوى",
          contentLanguageDesc: "تتبع الدروس والاختبارات لغة الواجهة المختارة.",
          linksTitle: "الوصول السريع",
          courses: "المساقات",
          coursesDesc: "استعرض الدروس والمسارات المتاحة.",
          progress: "التقدّم",
          progressDesc: "راجع إنجازك وإحصائياتك.",
          quizzes: "الاختبارات",
          quizzesDesc: "اختبر معرفتك وتابع نتائجك.",
          aiTutor: "المساعد الذكي",
          aiTutorDesc: "اسأل وتدرّب بمساعدة الذكاء الاصطناعي."
        },
        accessibility: {
          title: "إمكانية الوصول",
          desc: "الإمكانات المدعومة فعلياً في المنصة.",
          reduceMotionTitle: "تقليل الحركة",
          reduceMotionDesc: "تتبع الواجهة إعداد تقليل الحركة في نظامك تلقائياً. يمكنك تفعيله من إعدادات إمكانية الوصول في جهازك.",
          reducedBySystem: "مقلّل حسب النظام",
          fullMotion: "الحركة الكاملة",
          keyboardTitle: "التنقل بلوحة المفاتيح",
          keyboardDesc: "انتقل بين العناصر باستخدام Tab وEnter ومفاتيح الأسهم.",
          supported: "مدعوم",
          focusTitle: "مؤشرات التركيز",
          focusDesc: "تظهر حدود واضحة حول العنصر عند التنقل بلوحة المفاتيح.",
          enabled: "مفعّلة",
          directionTitle: "اتجاه النص",
          directionDesc: "يتكيف التخطيط تلقائياً مع لغة الواجهة.",
          rtl: "من اليمين إلى اليسار",
          ltr: "من اليسار إلى اليمين"
        },
        account: {
          title: "الحساب والخصوصية",
          desc: "معلومات حسابك والإجراءات المتاحة بأمان.",
          openProfile: "فتح الملف الشخصي",
          locked: "محمي",
          active: "نشط",
          suspended: "موقوف",
          memberSince: "عضو منذ",
          signOutTitle: "تسجيل الخروج",
          signOutDesc: "إنهاء الجلسة الحالية على هذا الجهاز.",
          signOut: "خروج",
          privacyNote: "تفضيلات هذه الصفحة تُحفظ في متصفحك، بينما تُدار بيانات حسابك عبر حسابك في EduFanor."
        },
        about: {
          title: "عن EduFanor",
          eyebrow: "منصة تعليمية للإسعافات الأولية",
          desc: "منصة تعليمية تساعدك على تعلّم الإسعافات الأولية والاستجابة للطوارئ عبر دروس منظمة واختبارات ومسارات تقدّم واضحة.",
          purposeLabel: "الغرض التعليمي",
          purposeValue: "تعلّم الإسعافات الأولية والاستجابة للطوارئ.",
          languagesLabel: "اللغات",
          languagesValue: "العربية والإنجليزية",
          version: "الإصدار 1.0",
          learnMore: "المزيد عن المنصة",
          disclaimer: "محتوى تعليمي فقط، ولا يُعد بديلاً عن التدريب المعتمد أو الاستشارة الطبية. في الطوارئ، اتصل بخدمات الإسعاف المحلية أولاً."
        }
      },
      aiTutorPage: {
        badge: "المساعد الذكي",
        statusChip: "يعمل الآن عبر Groq",
        title: "مساعدك الذكي للإسعافات الأولية",
        subtitle: "اسأل، تدرّب، وتفوّق: محادثة مباشرة مع مساعد إسعافي، سيناريوهات تدريبية واقعية، وخطة دراسية مخصّصة عليك بناء على تقدمك.",
        q1: "كيف أتصرف عند اختناق طفل؟",
        q2: "ما معدل الضغطات الصدرية الصحيح؟",
        q3: "كيف أعالج حرقاً من الدرجة الثانية؟",
        guideTitle: "هل تريد المزيد؟",
        guideSubtitle: "استعرض المساقات المتاحة أو اختبر نفسك بالاختبارات الرسمية",
        disclaimer: "المحتوى التعليمي لا يُغني عن الاتصال بخدمات الطوارئ أو التدريب المعتمد."
      },
      ai: {
        tabsLabel: "أقسام المساعد الذكي",
        tab: {
          chat: "المحادثة الذكية",
          scenarios: "سيناريوهات تدريبية",
          plan: "خطة التفوق"
        },
        suggest: {
          q1: "خطوات الإسعاف عند إصابة الرأس؟",
          q2: "كيف أتعامل مع نزيف حاد؟"
        },
        common: {
          retry: "إعادة المحاولة"
        },
        chat: {
          welcome: "مرحباً! أنا مساعد EduFanor الذكي للإسعافات الأولية. اسألني عن أي مهارة إسعافية وسأشرحها لك خطوة بخطوة. تذكّر: عند الطوارئ الحقيقية اتصل فوراً بخدمات الإسعاف.",
          panelTitle: "محادثة مباشرة",
          clear: "محادثة جديدة",
          retry: "إعادة",
          copy: "نسخ",
          copied: "تم النسخ",
          placeholder: "اكتب سؤالك الإسعافي...",
          send: "إرسال",
          hint: "اضغط Enter للإرسال وShift+Enter لسطر جديد. لا ترسل معلومات شخصية.",
          disclaimer: "⚠️ تنبيه: ذكاء EduFanor لأغراض تعليمية فقط. لا يغني عن الاستشارة الطبية المتخصصة. في حالة طوارئ حقيقية، اتصل فوراً بـ 15 / 911.",
          unavailable: "المعلّم الذكي غير متاح حالياً. يرجى المحاولة لاحقاً."
        },
        difficultyLabel: "مستوى الصعوبة",
        difficulty: {
          easy: "سهل",
          medium: "متوسط",
          hard: "صعب"
        },
        scenario: {
          title: "سيناريو إسعافي تفاعلي",
          subtitle: "مواقف واقعية لتطبيق ما تعلمته مع تغذية راجعة فورية",
          topicLabel: "اختر الموضوع",
          topics: {
            surprise: "موقف مفاجئ",
            choking: "الاختناق",
            burn: "الحروق",
            unconscious: "فقدان الوعي",
            cardiac: "القلب والتنفس",
            bleeding: "النزيف",
            injury: "الإصابات"
          },
          generate: "أنشئ سيناريو",
          reGenerate: "سيناريو جديد",
          building: "نبني موقفاً واقعياً للتدريب...",
          disclaimer: "تمرين تعليمي مولّد بالذكاء الاصطناعي — لا يغني عن الإسعاف الحقيقي أو الاتصال بالطوارئ (15).",
          correctTitle: "إجابة نموذجية!",
          wrongTitle: "هذه ليست أفضل خطوة",
          reviewLesson: "راجع الدرس المقترح"
        },
        plan: {
          title: "خطة التفوق الخاصة بك",
          subtitle: "مبنية على تقدمك الفعلي في المساقات المنشورة",
          generate: "أنشئ خطتي",
          thinking: "نحلل تقدمك ونصمّم خطتك...",
          privacyNote: "الخطة مبنية على أسماء الدروس وسجل الإنجاز فقط — لا يُرسل أي بيانات شخصية.",
          cached: "آخر خطة مولّدة: {{time}}",
          summaryLabel: "خلاصة وضعك",
          nextLabel: "الخطوات التالية",
          revisionLabel: "مواضيع تحتاج مراجعة",
          weekLabel: "خطة الأسبوعين",
          practiceLabel: "نصائح للتدريب"
        }
      },
      dashboard: {
        badge: "رحلتك التعليمية",
        welcomeBack: "مرحبًا،",
        studentName: "طالب أكاديمي",
        welcomeSubtitle: "واصل رحلة التعلّم واكتسب الثقة اللازمة للتصرف في حالات الطوارئ.",
        continueBtn: "واصل التعلّم",
        heroOverallProgress: "التقدّم الإجمالي",
        heroLessonsDone: "درس مكتمل",
        heroNoLessons: "لا توجد دروس بعد",
        heroCoursesDone: "مساقات مكتملة",
        heroBestScore: "أفضل نتيجة اختبار",
        heroNoQuiz: "خض اختباراً لتسجيل نتيجتك",
        toolsTitle: "أدوات التعلّم",
        emergencyTitle: "دليل الطوارئ السريع",
        emergencyDesc: "خطوات الاختناق والإنعاش القلبي والحروق في مكان واحد.",
        practiceQuizTitle: "اختبر نفسك",
        practiceQuizStart: "ابدأ اختبار تدريب الآن",
        recentActivityTitle: "نشاطك الأخير",
        noRecentActivity: "لا يوجد نشاط مسجّل بعد — ابدأ درسك الأول وسيظهر هنا.",
        activityLessonComplete: "أكملت درساً",
        activityCourseStart: "بدأت مساقاً",
        activityCourseComplete: "أكملت مساقاً",
        activityQuizAttempt: "خضت اختباراً",
        activityGeneric: "نشاط تعليمي",
        stats: {
          completedLessons: "الدروس المكتملة",
          learningProgress: "نسبة التقدّم",
          readyToBegin: "مستعد للبدء؟",
          quizAverage: "متوسط النتائج",
          bestQuizScore: "أفضل نتيجة اختبار",
          takeQuizToUnlock: "خض اختباراً لفتح النتيجة!",
          learningStreak: "أيام التعلّم المتتالية",
          startStreak: "ابدأ اليوم لبناء سلسلتك!",
          days: "أيام",
          availableCourses: "المساقات المتاحة",
          nextLesson: "خطوتك التالية",
          allDone: "أكملت جميع المساقات"
        },
        courseMeta: {
          lessons: "{{count}} دروس"
        },
        learningPath: {
          title: "مسارك التعليمي",
          subtitle: "ثلاث خطوات أساسية لإتقان الإسعافات الأولية",
          statusCompleted: "مكتمل",
          statusPending: "لم يبدأ",
          start: "ابدأ",
          resume: "واصل"
        },
        continueLearningSection: {
          title: "واصل التعلّم",
          resumeBtn: "متابعة الدرس",
          emptyTitle: "لم تبدأ أي دورة بعد",
          emptyDesc: "استكشف الدروس المتاحة وابدأ رحلة التعلّم اليوم في الإسعافات الأولية.",
          exploreBtn: "استكشف المساقات"
        },
        exploreSection: {
          title: "استكشف المساقات",
          subtitle: "مساقات أكاديمية موثوقة مصممة خصيصاً لإكسابك مهارات إنقاذ الحياة.",
          viewCourse: "عرض الدورة",
          viewAll: "عرض جميع المساقات",
          emptyTitle: "لا توجد مساقات مطابقة",
          emptyDesc: "جرّب تعديل كلمات البحث أو الفئة المختارة.",
          resetBtn: "إعادة تعيين الفلاتر"
        },
        progressSection: {
          title: "تقدّمك في التعلّم",
          completed: "دروس مكتملة",
          inProgress: "دروس قيد التعلم",
          viewDetails: "عرض تفاصيل التقدّم"
        },
        quizSection: {
          title: "اختبر معلوماتك",
          desc: "تدرّب على ما تعلّمته من خلال اختبارات تفاعلية وتابع نتائجك بشكل مستمر.",
          startBtn: "ابدأ الاختبار"
        },
        aiSection: {
          title: "تحدّث مع ذكاء EduFanor الاصطناعي",
          desc: "اطرح أسئلتك، وراجع المفاهيم، وتدرّب على ما تعلّمته بمساعدة المعلّم الذكي المعتمد.",
          poweredBy: "مدعوم بواسطة Groq",
          startBtn: "ابدأ المحادثة الذكية",
          askBtn: "اسأل المساعد الذكي"
        }
      },
      tifa: {
        name: "تيفا",
        companion: "رفيقتك في التعلّم",
        sayHello: "قل مرحباً",
        restTogether: "استرح معي",
        status: {
          happy: "سعيدة برؤيتك",
          celebrating: "تحتفل معك",
          excited: "متحمّسة للتعلّم",
          sleepy: "نعسانة بهدوء",
          sleeping: "نعسانة بهدوء",
          sad: "تستريح معك بهدوء",
          crying: "تستريح معك بهدوء"
        },
        messages: {
          welcomeBack: "أهلاً بعودتك! لنُكمل رحلة التعلّم معاً.",
          presentToday: "أنت هنا اليوم — رائع! لنتعلّم شيئاً جديداً.",
          hello: "مرحباً! سعيدة بوجودك هنا — هل نبدأ درساً قصيراً؟",
          keepGoing: "جهد رائع! خطوة صغيرة اليوم تصنع فرقاً كبيراً.",
          celebrate: "رائع! أُكمل هذا الإنجاز بنجاح.",
          studying: "أنت تدرس الآن — أنا هنا بجانبك.",
          lessonCompleted: "أكملت الدرس! عمل رائع.",
          quizStarted: "أنت قادر على ذلك — خذ وقتك.",
          quizPassed: "نجحت في الاختبار! فخورة بك كثيراً.",
          quizTryAgain: "محاولة جيدة! كل محاولة تعلّمنا شيئاً جديداً.",
          achievement: "كسبنا هذا الإنجاز معاً!",
          restMode: "تيفا تستريح الآن… وقت هادئ للراحة وإعادة الشحن.",
          comfort: "تيفا تستريح معك بهدوء… لا استعجال أبداً.",
          sleepy: "كنتُ أستريح أثناء غيابك… عودة هادئة بدون أي ضغط.",
          sad: "تيفا تستريح معك بهدوء… متى ما كنت مستعداً، نُكمل معاً دون أي استعجال."
        }
      },
      dailyActivity: {
        title: "نشاطك اليومي",
        subtitle: "الأيام التي سجّلتِ فيها الدخول إلى حسابك.",
        previousMonth: "الشهر السابق",
        nextMonth: "الشهر التالي",
        today: "اليوم",
        visited: "يوم زيارة",
        todayLegend: "اليوم",
        selectedLegend: "المحدد",
        loggedIn: "تم تسجيل الدخول في هذا اليوم.",
        loggedInWithActivity_one: "تم تسجيل الدخول في هذا اليوم، مع نشاط تعليمي واحد مسجّل.",
        loggedInWithActivity_two: "تم تسجيل الدخول في هذا اليوم، مع نشاطين تعليميين مسجّلين.",
        loggedInWithActivity_few: "تم تسجيل الدخول في هذا اليوم، مع {{count}} أنشطة تعليمية مسجّلة.",
        loggedInWithActivity_many: "تم تسجيل الدخول في هذا اليوم، مع {{count}} نشاطاً تعليمياً مسجّلاً.",
        loggedInWithActivity_other: "تم تسجيل الدخول في هذا اليوم، مع {{count}} نشاطاً تعليمياً مسجّلاً.",
        noVisit: "لا توجد زيارة مسجّلة في هذا اليوم بعد — يوم جديد بانتظارك.",
        futureDay: "هذا اليوم قادم لاحقاً، ولا توجد زيارة مسجّلة له بعد.",
        loading: "جارٍ تحميل أيام زيارتك…",
        streak: "سلسلة الزيارات المتتالية: {{count}} يوم",
        streakOne: "سلسلة الزيارات المتتالية: يوم واحد",
        streak_one: "سلسلة الزيارات المتتالية: يوم واحد",
        streak_two: "سلسلة الزيارات المتتالية: يومين",
        streak_few: "سلسلة الزيارات المتتالية: {{count}} أيام",
        streak_many: "سلسلة الزيارات المتتالية: {{count}} يوماً",
        streak_other: "سلسلة الزيارات المتتالية: {{count}} يوماً",
        noStreak: "زيارة اليوم تبدأ سلسلة الزيارات الخاصة بك.",
        visitsThisMonth_zero: "لا توجد زيارات مسجّلة هذا الشهر بعد.",
        visitsThisMonth_one: "زرتَ المنصة يوماً واحداً هذا الشهر.",
        visitsThisMonth_two: "زرتَ المنصة يومين هذا الشهر.",
        visitsThisMonth_few: "زرتَ المنصة {{count}} أيام هذا الشهر.",
        visitsThisMonth_many: "زرتَ المنصة {{count}} يوماً هذا الشهر.",
        visitsThisMonth_other: "زرتَ المنصة {{count}} يوماً هذا الشهر."
      },
      footer: {
        desc: "EduFanor — تعلّم اليوم، واستعد للغد.",
        courses: "المساقات",
        aiTutor: "المساعد الذكي",
        terms: "الشروط والأحكام",
        privacy: "سياسة الخصوصية",
        copyright: "جميع الحقوق محفوظة © EduFanor 2026",
        learn: "تعلّم",
        platform: "المنصة",
        about: "عن المنصة",
        notes: "ملاحظات",
        disclaimer: "المحتوى تعليمي فقط. في الطوارئ، اتصل بخدمات الإسعاف المحلية أولاً."
      },
      coursesPage: {
        badge: "مكتبة الإسعافات الأولية",
        title: "المساقات التعليمية",
        subtitle: "مساقات مصممة خطوة بخطوة لإكسابك مهارات إنقاذ الحياة، من الأساسيات إلى الحالات المتقدمة.",
        searchPlaceholder: "ابحث عن مساق أو مهارة إسعافية...",
        lessonsCount: "دروس",
        startCourse: "ابدأ المساق",
        continueCourse: "واصل المساق",
        completed: "مكتمل",
        statsCourses: "مساقات",
        statsLessons: "دروس إجمالية",
        emptyTitle: "لا توجد نتائج مطابقة",
        emptyDesc: "جرّب كلمات بحث مختلفة أو استعرض جميع المساقات المتاحة.",
        resetSearch: "عرض جميع المساقات"
      },
      lessonPage: {
        backToCourses: "العودة للمساقات",
        stepTitle: "الخطوة",
        safetyWarning: "تنبيه طبي",
        prevStep: "الخطوة السابقة",
        nextStep: "الخطوة التالية",
        startQuiz: "إكمال المساق والعودة",
        progressLabel: "تقدّم الدرس",
        completedToast: "تم تسجيل إكمال الدرس بنجاح! 🎉",
        finishHint: "أكملت جميع الخطوات — يمكنك إعادة المراجعة في أي وقت."
      },
      coursesData: [
        {
          id: "cpr",
          category: "cpr",
          title: "أساسيات الإنعاش القلبي الرئوي (CPR)",
          description: "تعلم خطوات الإنعاش القلبي الرئوي والتعامل مع حالات التوقف القلبي المفاجئ بثقة.",
          duration: "25 دقيقة",
          lessons: 4,
          level: "مبتدئ",
          progress: 0,
          steps: [
            {
              title: "تأكد من أمان المكان",
              content: "تأكد من أن المكان آمن لك وللمصاب قبل الاقتراب، ثم افحص استجابته بصوت عالٍ وهزّ كتفيه بلطف للتحقق من الوعي."
            },
            {
              title: "اطلب المساعدة فوراً",
              content: "اتصل برقم الإسعاف أو اطلب من شخص قريب الاتصال، واطلب جهاز الصدمات الكهربائية إن كان متوفراً بالقرب منك.",
              warning: "لا تتجاهل الاتصال بالإسعاف حتى لو بدا المصاب متحسناً."
            },
            {
              title: "ابدأ الضغطات الصدرية",
              content: "ضع يديك في منتصف الصدر وابدأ 30 ضغطة بعمق 5-6 سم وبمعدل 100-120 ضغطة في الدقيقة، مع السماح للصدر بالارتفاع بين الضغطات."
            },
            {
              title: "استمر حتى وصول المساعدة",
              content: "واصل دورات 30 ضغطة و2 نفس إن كنت مدرباً، ولا تتوقف إلا عند وصول الإسعاف أو استعادة المصاب للوعي.",
              warning: "لا توقف الإنعاش إلا لضرورة قصوى أو عند وصول فريق الإسعاف."
            }
          ]
        },
        {
          id: "choking",
          category: "choking",
          title: "الاستجابة لحالات الاختناق",
          description: "تطبيق مناورة هيمليخ وإزالة انسداد مجرى الهواء لدى الكبار والأطفال.",
          duration: "15 دقيقة",
          lessons: 3,
          level: "مبتدئ",
          progress: 0,
          steps: [
            {
              title: "شجعه على السعال",
              content: "إذا كان المصاب قادراً على السعال أو الكلام، شجعه على السعال بقوة ولا تتدخل؛ فالسعال القوي قد يطرد الجسم العالق وحده."
            },
            {
              title: "وجّه 5 ضربات على الظهر",
              content: "قف بجانب المصاب وأمِل جسمه للأمام، ثم وجّه 5 ضربات قوية بكعب يدك بين لوحي الكتف."
            },
            {
              title: "نفّذ مناورة هيمليخ",
              content: "طبّق 5 ضغطات بطنية فوق السرة وتحت القص باتجاه الأعلى حتى خروج الجسم، وتناوب بين 5 ضربات ظهر و5 ضغطات بطنية.",
              warning: "إذا فقد المصاب الوعي، ابدأ فوراً بالإنعاش القلبي الرئوي واطلب الإسعاف."
            }
          ]
        },
        {
          id: "burns",
          category: "burns",
          title: "العناية بالحروق والإصابات",
          description: "الإسعافات الأولية للحروق من الدرجة الأولى والثانية والتضميد المعقم الصحيح.",
          duration: "20 دقيقة",
          lessons: 3,
          level: "متقدم",
          progress: 0,
          steps: [
            {
              title: "أبعده عن مصدر الحرق",
              content: "أوقف التعرض لمصدر الحرارة فوراً، واخلع الملابس والمجوهرات غير الملتصقة بالحرق بحذر شديد."
            },
            {
              title: "برّد المنطقة المصابة",
              content: "ضع المنطقة المصابة تحت ماء جاري فاتر لمدة 10 إلى 15 دقيقة لتقليل الألم والضرر.",
              warning: "لا تستخدم الثلج أو المعجون أو الزيت على الحرق إطلاقاً."
            },
            {
              title: "غطِّ الحرق بضمادة معقمة",
              content: "غطِّ الحرق بضمادة معقمة غير لاصقة وتجنب لمس الفقاعات أو فقئها.",
              warning: "راجع الطبيب فوراً للحروق الكبيرة أو حروق الوجه واليدين والمفاصل."
            }
          ]
        }
      ]
    }
  },
  en: {
    translation: {
      nav: {
        brand: "EduFanor",
        tagline: "First Aid Academy",
        dashboard: "Dashboard",
        myCourses: "My Courses",
        aiTutor: "AI Tutor",
        login: "Login",
        getStarted: "Get Started",
        profile: "Profile",
        settings: "Settings",
        logout: "Logout",
        progress: "Progress",
        quizzes: "Quizzes",
        home: "Home",
        admin: "Admin panel",
        studentNavigation: "Student navigation",
        toggleTheme: "Toggle theme",
        toggleLanguage: "Switch language",
        toggleMenu: "Toggle menu"
      },
      common: {
        lessons: "Lessons",
        minutes: "mins",
        level: "Level",
        comingSoon: "Coming soon",
        skipToContent: "Skip to main content"
      },
      error: {
        title: "Something went wrong",
        desc: "An unexpected error occurred. Please try again.",
        retry: "Try Again"
      },
      notFound: {
        title: "Page not found",
        desc: "The page you are looking for does not exist or has been moved.",
        backHome: "Back to Dashboard"
      },
      auth: {
        loginTitle: "Welcome back",
        loginSubtitle: "Sign in to continue your first aid learning journey",
        registerTitle: "Create your account",
        registerSubtitle: "Join EduFanor and start learning life-saving first aid skills",
        name: "Full Name",
        namePlaceholder: "e.g. Noura Lajjar",
        email: "Email Address",
        emailPlaceholder: "name@example.com",
        password: "Password",
        passwordPlaceholder: "••••••••",
        showPassword: "Show password",
        hidePassword: "Hide password",
        loginBtn: "Sign in",
        registerBtn: "Create account",
        loggingIn: "Signing in...",
        invalidCredentials: "Invalid email or password.",
        accountSuspended: "This account is suspended. Please contact the platform administrator.",
        networkError: "Could not connect to EduFanor. Check your connection and try again.",
        serviceUnavailable: "Sign-in is not configured. Please contact the platform administrator.",
        serverError: "The server encountered an error during sign-in. Please try again later.",
        loginFailed: "Unable to sign in. Please try again.",
        registering: "Creating account...",
        noAccount: "Don't have an account?",
        hasAccount: "Already have an account?",
        signUp: "Sign up",
        signIn: "Sign in",
        brandTagline: "Learn first aid with clarity and confidence",
        point1: "Interactive lessons in clear academic language",
        point2: "Track your progress step by step",
        point3: "A quick emergency guide always at hand",
        resetPasswordSubject: "Password Reset Request",
        emailRequired: "Email is required",
        sending: "Sending...",
        sendResetLink: "Send reset link",
        resetRequestFailed: "Failed to send reset request. Please try again.",
        passwordsDoNotMatch: "Passwords do not match",
        passwordTooShort: "Password must be at least 8 characters",
        resetting: "Resetting...",
        resetFailed: "Password reset failed. Please try again.",
        verifyOtp: "Verify code",
        verifying: "Verifying...",
        resendCode: "Resend code",
        resending: "Resending...",
        emailDeliveryUnavailable:
          "Email delivery is unavailable in this environment. Check the server console for the verification code."
      },
      mission: {
        badge: "Our Core Mission",
        title: "Empowering Everyone to Save Lives in Critical Moments",
        desc: "Our goal with EduFanor is not just academic theory, but empowering everyday individuals with the skills and confidence to assist anyone in need while waiting for professional help.",
        btn: "Join Us & Start Learning"
      },
      studentCard: {
        title: "Learning Badge",
        subtitle: "Your identity within the EduFanor learning space",
        idLabel: "Student ID:",
        statusLabel: "Status:",
        active: "Active",
        guest: "Guest (not signed in)"
      },
      achievement: {
        sectionTitle: "Learning achievement",
        sectionSubtitle: "Saved to your account so you can return to it anytime.",
        loading: "Loading your achievement",
        completedStatus: "Learning journey completed",
        dashboardMessage: "Congratulations on completing all published lessons and assessments.",
        reopen: "View achievement",
        loadError: "Your achievement could not be loaded. Check your connection and try again.",
        progressTitle: "Keep going on your learning journey",
        progressSummary: "Lessons completed: {{completed}} / {{total}} · Assessments passed: {{passed}} / {{assessments}}",
        continueLearning: "Continue learning",
        label: "LEARNING JOURNEY COMPLETED",
        congratulations: "Congratulations!",
        journeyCompleted: "Learning Journey Completed",
        graphicTitle: "EduFanor Learning Achievement",
        graphicDescription: "A personal learning achievement for {{name}}.",
        graphicMessageLine1: "You've successfully completed all available First Aid lessons",
        graphicMessageLine2: "on EduFanor.",
        completedOn: "COMPLETION DATE",
        disclaimer: "Personal learning milestone only — not a professional qualification.",
        footer: "EduFanor · Learn · Prepare · Respond",
        celebrationMessage: "You've completed your learning journey with EduFanor.",
        close: "Close",
        downloadButton: "Download Achievement",
        linkedinButton: "Share on LinkedIn",
        shareMessageLabel: "Prepared sharing message",
        copyMessage: "Copy sharing message",
        linkedinImageNote: "LinkedIn opens a link-sharing dialog only. Download the PNG and attach it manually to your post.",
        shareMessage: "I, {{name}}, completed my learning journey with EduFanor! Explore the platform: {{url}}",
        downloadReady: "Your achievement PNG is ready to download.",
        downloadError: "The achievement image could not be created. Please try again.",
        linkedinOpened: "The LinkedIn sharing dialog opened. Download and attach your PNG manually.",
        messageCopied: "Sharing message copied.",
        copyError: "The message could not be copied. You can select and copy it manually.",
        assessmentRequired: "Pass this lesson's published assessment before completing it.",
        previousLessonRequired: "Complete earlier lessons in this course first.",
        lessonStartError: "The lesson start could not be verified. Check your connection and try again.",
        lessonCompleteError: "Your progress could not be saved. Please try again.",
        serverConnectionError: "EduFanor could not verify your progress. Check your connection and try again.",
        goToAssessment: "Open lesson assessment",
        savingProgress: "Saving progress...",
        verifyingAssessment: "Verifying...",
        answerRecorded: "Your answer is recorded. The result will be shown after submission.",
        assessmentPassed: "You passed this assessment.",
        assessmentPassingScore: "You need {{score}}% to pass this assessment.",
        assessmentLoadError: "The lesson assessment could not be loaded. Check your connection and try again.",
        assessmentNotFound: "No published assessment was found for this lesson.",
        assessmentSubmitError: "Your answers could not be submitted and verified. Please try again.",
        assessmentNetworkError: "Unable to reach EduFanor to verify this assessment.",
        loadingAssessment: "Loading assessment...",
        returnToLesson: "Return to lesson",
        quizCorrect: "Correct",
        quizIncorrect: "Incorrect",
        quizCorrectAnswer: "Correct answer",
        quizYourAnswer: "Your answer",
        quizExplanation: "Explanation",
        quizScoreSummary: "Score summary",
        quizScoreLine: "{{correct}} / {{total}} correct",
        quizPassedTitle: "Quiz passed",
        quizFailedTitle: "Quiz completed",
        quizRetry: "Retry quiz",
        quizNextQuestion: "Next Question",
        quizSubmit: "Submit Quiz",
        quizSubmitting: "Submitting answers...",
        quizAllAnswered: "All questions answered",
        quizAnswerAll: "Please answer all questions.",
        quizNoQuestions: "No questions in this quiz.",
        quizSaved: "Your score was saved to your progress.",
        quizNextStepUnlocked: "You can now continue to the next step."
      },
      filter: {
        all: "All Courses",
        cpr: "CPR Basics",
        choking: "Choking Relief",
        burns: "Burns & Wounds",
        bleeding: "Bleeding",
        searchPlaceholder: "Search courses or first aid skills..."
      },
      challenge: {
        title: "Daily Emergency Scenario",
        subtitle: "Test your quick response skills in critical situations",
        question: "What is the first step when you find an unconscious person who is not breathing?",
        opt1: "Call emergency services immediately & begin chest compressions (CPR).",
        opt2: "Give them water immediately.",
        opt3: "Wait 10 minutes to see if they wake up.",
        correctMsg: "Correct answer! Calling emergency services & starting CPR saves lives.",
        wrongMsg: "Incorrect! The proper response is to request emergency services & begin CPR."
      },
      certificateCard: {
        title: "Digital Certificate of Completion",
        desc: "Complete all core courses to earn a verified certificate under your name.",
        status: "In Progress (0/3 courses completed)"
      },
      certificate: {
        view: "View Certificate",
        claim: "Claim Certificate",
        title: "Certificate of Completion",
        subtitle: "Awarded in recognition of completing a first-aid learning course on EduFanor.",
        presentedTo: "Presented to",
        forCompleting: "For successfully completing",
        completedOn: "Completion date",
        certificateId: "Certificate ID",
        verifyAt: "Verify at",
        download: "Download Certificate",
        print: "Print / Save PDF",
        share: "Share",
        shareLinkedIn: "Share on LinkedIn",
        linkCopied: "Link copied!",
        copyFailed: "Could not copy link",
        backToCourses: "Back to courses",
        notCompleted: "Complete all lessons in this course to view your certificate.",
        educationalNote: "Personal learning achievement — not a professional or medical qualification.",
        organization: "EduFanor",
        signature: "EduFanor Learning Team"
      },
      badges: {
        title: "Achievement Badges",
        subtitle: "Keep learning and earn academic badges with every step you complete",
        b1Title: "Novice Rescuer",
        b1Desc: "Earned upon registration & starting first lesson",
        b2Title: "CPR Expert",
        b2Desc: "Complete the Cardiopulmonary Resuscitation course",
        b3Title: "Rapid Responder",
        b3Desc: "Achieve a 100% score in any interactive quiz"
      },
      quickGuide: {
        title: "Emergency Pocket Guide",
        btnText: "Quick Emergency Guide",
        chokingTitle: "Choking Emergency",
        chokingDesc: "Give 5 back blows followed by 5 abdominal thrusts (Heimlich maneuver).",
        cprTitle: "CPR Instructions",
        cprDesc: "Push hard and fast in the center of the chest at 100-120 compressions per minute.",
        burnsTitle: "Minor Burns",
        burnsDesc: "Cool the burn with cool running water for 10 to 15 minutes immediately."
      },
      profilePage: {
        title: "Student Profile",
        subtitle: "Update your personal information and select your favorite avatar",
        chooseAvatar: "Pick a cute avatar for your profile",
        fullName: "Full Name",
        email: "Email Address",
        bio: "About You",
        bioPlaceholder: "Write a short bio about your interests in learning first aid...",
        saveBtn: "Save Changes",
        successMsg: "Profile information updated successfully!",
        previewLabel: "Card Preview",
        studentFallback: "Academic Student"
      },
      settingsPage: {
        eyebrow: "Student settings",
        title: "Settings",
        subtitle: "Customize your EduFanor learning experience: language, appearance and account in one place.",
        sectionsLabel: "Settings sections",
        sections: {
          general: "General",
          learning: "Learning",
          accessibility: "Accessibility",
          account: "Account",
          about: "About"
        },
        general: {
          title: "General preferences",
          desc: "Core language and appearance for the EduFanor interface.",
          languageTitle: "Interface language",
          languageDesc: "The interface and learning content update instantly when you change language.",
          arabic: "العربية",
          english: "English",
          appearanceTitle: "Appearance",
          appearanceDesc: "Choose light or dark mode. Your choice is saved in this browser.",
          light: "Light",
          dark: "Dark"
        },
        learning: {
          title: "Learning",
          desc: "Quick access to your learning space and supported content settings.",
          contentLanguageTitle: "Content language",
          contentLanguageDesc: "Lessons and quizzes follow the interface language you choose.",
          linksTitle: "Quick access",
          courses: "Courses",
          coursesDesc: "Browse the available lessons and learning paths.",
          progress: "Progress",
          progressDesc: "Review your achievements and statistics.",
          quizzes: "Quizzes",
          quizzesDesc: "Test your knowledge and track your results.",
          aiTutor: "AI Tutor",
          aiTutorDesc: "Ask questions and practise with AI assistance."
        },
        accessibility: {
          title: "Accessibility",
          desc: "What the platform actually supports.",
          reduceMotionTitle: "Reduced motion",
          reduceMotionDesc: "The interface follows your system's reduced-motion setting automatically. You can enable it in your device's accessibility settings.",
          reducedBySystem: "Reduced (system)",
          fullMotion: "Full motion",
          keyboardTitle: "Keyboard navigation",
          keyboardDesc: "Move through the interface with Tab, Enter and the arrow keys.",
          supported: "Supported",
          focusTitle: "Focus indicators",
          focusDesc: "A clear outline appears around elements focused with the keyboard.",
          enabled: "Enabled",
          directionTitle: "Text direction",
          directionDesc: "The layout adapts automatically to the interface language.",
          rtl: "Right to left",
          ltr: "Left to right"
        },
        account: {
          title: "Account & privacy",
          desc: "Your account information and the actions available to you.",
          openProfile: "Open profile",
          locked: "Protected",
          active: "Active",
          suspended: "Suspended",
          memberSince: "Member since",
          signOutTitle: "Sign out",
          signOutDesc: "End the current session on this device.",
          signOut: "Sign out",
          privacyNote: "Preferences on this page are stored in your browser, while your account data is managed through your EduFanor account."
        },
        about: {
          title: "About EduFanor",
          eyebrow: "A first-aid learning platform",
          desc: "A learning platform that helps you master first aid and emergency response through structured lessons, quizzes and clear progress paths.",
          purposeLabel: "Educational purpose",
          purposeValue: "Learning first aid and emergency response.",
          languagesLabel: "Languages",
          languagesValue: "Arabic and English",
          version: "Version 1.0",
          learnMore: "More about the platform",
          disclaimer: "Educational content only. It does not replace certified training or medical advice. In an emergency, contact local emergency services first."
        }
      },
      aiTutorPage: {
        badge: "AI Tutor",
        statusChip: "Live with Groq",
        title: "Your first aid AI tutor",
        subtitle: "Ask, practice, and excel: chat with a first-aid assistant, train with realistic scenarios, and get a study plan built from your progress.",
        q1: "What should I do when a child is choking?",
        q2: "What is the correct chest compression rate?",
        q3: "How do I treat a second-degree burn?",
        guideTitle: "Want to go further?",
        guideSubtitle: "Browse the available courses or test yourself with the official quizzes",
        disclaimer: "Educational content does not replace emergency services or certified training."
      },
      ai: {
        tabsLabel: "Tutor sections",
        tab: {
          chat: "Smart chat",
          scenarios: "Practice scenarios",
          plan: "Study plan"
        },
        suggest: {
          q1: "First aid steps for a head injury?",
          q2: "How should I handle severe bleeding?"
        },
        common: {
          retry: "Try again"
        },
        chat: {
          welcome: "Hi! I am the EduFanor AI tutor for first aid. Ask me about any first-aid skill and I will walk you through it step by step. Remember: in a real emergency, always call emergency services first.",
          panelTitle: "Live chat",
          clear: "New chat",
          retry: "Retry",
          copy: "Copy",
          copied: "Copied",
          placeholder: "Type your first-aid question...",
          send: "Send",
          hint: "Press Enter to send and Shift+Enter for a new line. Never share personal information.",
          disclaimer: "⚠️ Disclaimer: EduFanor AI is for educational purposes only. It does not replace professional medical advice. In a real emergency, call 15 / 911 immediately.",
          unavailable: "The AI Tutor is currently unavailable. Please try again later."
        },
        difficultyLabel: "Difficulty level",
        difficulty: {
          easy: "Easy",
          medium: "Medium",
          hard: "Hard"
        },
        scenario: {
          title: "Interactive first-aid scenario",
          subtitle: "Realistic situations to apply what you learned, with instant feedback",
          topicLabel: "Pick a topic",
          topics: {
            surprise: "Surprise me",
            choking: "Choking",
            burn: "Burns",
            unconscious: "Unconsciousness",
            cardiac: "Heart & breathing",
            bleeding: "Bleeding",
            injury: "Injuries"
          },
          generate: "Create scenario",
          reGenerate: "New scenario",
          building: "Building a realistic training situation...",
          disclaimer: "An AI-generated educational exercise — it does not replace real first aid or calling emergency services (15).",
          correctTitle: "Model answer!",
          wrongTitle: "Not the best next step",
          reviewLesson: "Review the suggested lesson"
        },
        plan: {
          title: "Your success plan",
          subtitle: "Built from your actual progress in published courses",
          generate: "Generate my plan",
          thinking: "Analyzing your progress and designing your plan...",
          privacyNote: "The plan uses only lesson titles and completion records — no personal data is sent.",
          cached: "Last plan generated: {{time}}",
          summaryLabel: "Where you stand",
          nextLabel: "Next steps",
          revisionLabel: "Topics to revisit",
          weekLabel: "Seven-day plan",
          practiceLabel: "Practice tips"
        }
      },
      dashboard: {
        badge: "Your Learning Journey",
        welcomeBack: "Welcome,",
        studentName: "Academic Student",
        welcomeSubtitle: "Continue your learning journey and build the confidence to respond to emergencies.",
        continueBtn: "Continue Learning",
        heroOverallProgress: "Overall progress",
        heroLessonsDone: "lessons completed",
        heroNoLessons: "No lessons yet",
        heroCoursesDone: "Courses completed",
        heroBestScore: "Best quiz score",
        heroNoQuiz: "Take a quiz to record a score",
        toolsTitle: "Learning tools",
        emergencyTitle: "Quick Emergency Guide",
        emergencyDesc: "Choking, CPR and burns steps in one place.",
        practiceQuizTitle: "Test yourself",
        practiceQuizStart: "Start a practice quiz now",
        recentActivityTitle: "Your recent activity",
        noRecentActivity: "No activity recorded yet — start your first lesson and it will appear here.",
        activityLessonComplete: "Completed a lesson",
        activityCourseStart: "Started a course",
        activityCourseComplete: "Completed a course",
        activityQuizAttempt: "Took a quiz",
        activityGeneric: "Learning activity",
        stats: {
          completedLessons: "Completed Lessons",
          learningProgress: "Learning Progress",
          readyToBegin: "Ready to begin?",
          quizAverage: "Quiz Average",
          bestQuizScore: "Best quiz score",
          takeQuizToUnlock: "Take a quiz to unlock!",
          learningStreak: "Learning Streak",
          startStreak: "Start today to build your streak!",
          days: "Days",
          availableCourses: "Available Courses",
          nextLesson: "Your Next Step",
          allDone: "All courses completed"
        },
        courseMeta: {
          lessons: "{{count}} lessons"
        },
        learningPath: {
          title: "Your Learning Path",
          subtitle: "Three essential steps to master first aid",
          statusCompleted: "Completed",
          statusPending: "Not started",
          start: "Start",
          resume: "Resume"
        },
        continueLearningSection: {
          title: "Continue Learning",
          resumeBtn: "Resume Lesson",
          emptyTitle: "You haven't started a course yet",
          emptyDesc: "Explore the available lessons and begin your learning journey in first aid today.",
          exploreBtn: "Explore Courses"
        },
        exploreSection: {
          title: "Explore Courses",
          subtitle: "Verified academic courses designed to equip you with life-saving skills.",
          viewCourse: "View Course",
          viewAll: "View All Courses",
          emptyTitle: "No matching results",
          emptyDesc: "Try adjusting your search terms or the selected category.",
          resetBtn: "Reset filters"
        },
        progressSection: {
          title: "Your Learning Progress",
          completed: "Completed Lessons",
          inProgress: "In-Progress Lessons",
          viewDetails: "View Detailed Progress"
        },
        quizSection: {
          title: "Test Your Knowledge",
          desc: "Practice what you've learned with interactive quizzes and track your results.",
          startBtn: "Start a Quiz"
        },
        aiSection: {
          title: "Chat with EduFanor AI",
          desc: "Ask questions, review concepts, and practise what you've learned with your AI learning assistant.",
          poweredBy: "Powered by Groq",
          startBtn: "Start AI Chat",
          askBtn: "Ask AI Tutor"
        }
      },
      tifa: {
        name: "TIFA",
        companion: "Your learning companion",
        sayHello: "Say hello",
        restTogether: "Rest together",
        status: {
          happy: "Happy to see you",
          celebrating: "Celebrating with you",
          excited: "Excited to learn",
          sleepy: "Resting quietly",
          sleeping: "Resting quietly",
          sad: "Resting with you",
          crying: "Resting with you"
        },
        messages: {
          welcomeBack: "Welcome back! Let's pick up where you left off.",
          presentToday: "You're here today — wonderful! Let's learn something new.",
          hello: "Hi there! Glad you're here — shall we start a short lesson?",
          keepGoing: "You're doing great — one small step today makes a difference.",
          celebrate: "Amazing! Well done completing that milestone.",
          studying: "You're studying — I'm right here with you.",
          lessonCompleted: "Lesson complete! Wonderful work.",
          quizStarted: "You've got this — take your time.",
          quizPassed: "Quiz passed! I'm so proud of you.",
          quizTryAgain: "Good effort! Every try teaches us something new.",
          achievement: "We earned this together!",
          restMode: "TIFA is resting now… a quiet moment to recharge.",
          comfort: "TIFA is resting quietly with you… no rush at all.",
          sleepy: "I was resting while you were away… no pressure, just a calm return.",
          sad: "TIFA is resting quietly with you… whenever you're ready, we'll continue together, gently."
        }
      },
      dailyActivity: {
        title: "Your Daily Activity",
        subtitle: "The days you signed in to your account.",
        previousMonth: "Previous month",
        nextMonth: "Next month",
        today: "Today",
        visited: "Visited day",
        todayLegend: "Today",
        selectedLegend: "Selected",
        loggedIn: "You signed in on this day.",
        loggedInWithActivity_one: "You signed in on this day, with 1 learning activity.",
        loggedInWithActivity_other: "You signed in on this day, with {{count}} learning activities.",
        noVisit: "No visit recorded on this day yet — a fresh start awaits.",
        futureDay: "This day is still to come, so there is no visit recorded yet.",
        loading: "Loading your visit days…",
        streak: "Consecutive visit streak: {{count}} days",
        streakOne: "Consecutive visit streak: 1 day",
        streak_one: "Consecutive visit streak: 1 day",
        streak_other: "Consecutive visit streak: {{count}} days",
        noStreak: "Visit today to start your visit streak.",
        visitsThisMonth_one: "You visited on 1 day this month.",
        visitsThisMonth_other: "You visited on {{count}} days this month."
      },
      footer: {
        desc: "EduFanor — Learn today. Be ready tomorrow.",
        courses: "Courses",
        aiTutor: "AI Tutor",
        terms: "Terms & Conditions",
        privacy: "Privacy Policy",
        copyright: "All rights reserved © EduFanor 2026",
        learn: "Learn",
        platform: "Platform",
        about: "About",
        notes: "Notes",
        disclaimer: "Educational content only. In an emergency, contact local emergency services first."
      },
      coursesPage: {
        badge: "First Aid Library",
        title: "Learning Courses",
        subtitle: "Step-by-step courses that build life-saving first aid skills, from the basics to advanced cases.",
        searchPlaceholder: "Search courses or first aid skills...",
        lessonsCount: "lessons",
        startCourse: "Start Course",
        continueCourse: "Continue",
        completed: "Completed",
        statsCourses: "Courses",
        statsLessons: "Total lessons",
        emptyTitle: "No matching results",
        emptyDesc: "Try different search terms or browse all available courses.",
        resetSearch: "Show all courses"
      },
      lessonPage: {
        backToCourses: "Back to Courses",
        stepTitle: "Step",
        safetyWarning: "Medical Warning",
        prevStep: "Previous Step",
        nextStep: "Next Step",
        startQuiz: "Complete & Return",
        progressLabel: "Lesson progress",
        completedToast: "Lesson completed successfully! 🎉",
        finishHint: "You completed all steps — you can review them again anytime."
      },
      coursesData: [
        {
          id: "cpr",
          category: "cpr",
          title: "Cardiopulmonary Resuscitation (CPR) Basics",
          description: "Learn CPR steps and handle sudden cardiac arrest with confidence and speed.",
          duration: "25 mins",
          lessons: 4,
          level: "Beginner",
          progress: 0,
          steps: [
            {
              title: "Make sure the scene is safe",
              content: "Check that the area is safe for you and the casualty, then check responsiveness by speaking loudly and gently tapping their shoulders."
            },
            {
              title: "Call for help immediately",
              content: "Call the emergency number or ask someone nearby to call, and request an AED if one is available close by.",
              warning: "Never skip calling emergency services, even if the casualty seems to be improving."
            },
            {
              title: "Begin chest compressions",
              content: "Place your hands at the center of the chest and give 30 compressions 5-6 cm deep at a rate of 100-120 per minute, allowing full chest recoil between compressions."
            },
            {
              title: "Continue until help arrives",
              content: "Keep cycles of 30 compressions and 2 rescue breaths if trained, and do not stop unless the casualty recovers or emergency services take over.",
              warning: "Only pause CPR when absolutely necessary or when the ambulance team arrives."
            }
          ]
        },
        {
          id: "choking",
          category: "choking",
          title: "Emergency Response to Choking",
          description: "Apply the Heimlich maneuver to clear severe airway obstructions in adults and children.",
          duration: "15 mins",
          lessons: 3,
          level: "Beginner",
          progress: 0,
          steps: [
            {
              title: "Encourage forceful coughing",
              content: "If the casualty can cough or speak, encourage strong coughing and do not intervene; a forceful cough may clear the blockage on its own."
            },
            {
              title: "Give 5 back blows",
              content: "Stand beside the casualty, lean them forward, and deliver 5 firm blows with the heel of your hand between the shoulder blades."
            },
            {
              title: "Perform the Heimlich maneuver",
              content: "Give 5 abdominal thrusts above the navel and below the ribcage, alternating between 5 back blows and 5 abdominal thrusts until the object is expelled.",
              warning: "If the casualty becomes unconscious, start CPR immediately and call emergency services."
            }
          ]
        },
        {
          id: "burns",
          category: "burns",
          title: "Wound Care and Burn Management",
          description: "First aid procedures for first and second-degree burns and sterile bandaging techniques.",
          duration: "20 mins",
          lessons: 3,
          level: "Advanced",
          progress: 0,
          steps: [
            {
              title: "Remove from the heat source",
              content: "Stop exposure to the heat source immediately, and carefully remove clothing and jewelry that are not stuck to the burn."
            },
            {
              title: "Cool the affected area",
              content: "Hold the area under cool running water for 10 to 15 minutes to reduce pain and damage.",
              warning: "Never apply ice, toothpaste, or oil to a burn."
            },
            {
              title: "Cover the burn with a sterile dressing",
              content: "Cover the burn with a sterile, non-stick dressing and avoid touching or popping any blisters.",
              warning: "Seek medical care for large burns or burns on the face, hands, or joints."
            }
          ]
        }
      ]
    }
  }
};

resources.ar.translation.admin = adminResources.ar.admin;
resources.en.translation.admin = adminResources.en.admin;

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: localStorage.getItem('edu_lang') || 'ar',
    fallbackLng: 'ar',
    interpolation: {
      escapeValue: false
    }
  });

const updateDirection = (lang) => {
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
};

updateDirection(i18n.language);

i18n.on('languageChanged', (lang) => {
  localStorage.setItem('edu_lang', lang);
  updateDirection(lang);
});

export default i18n;