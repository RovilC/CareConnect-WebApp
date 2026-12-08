/* =========================================================
   i18n.js: English and Filipino text
   ---------------------------------------------------------
   All words shown on screen live here. Use I18n.t('key').
   {name} style placeholders are filled in with values:
     I18n.t('parent.with', { name: 'Ms. Maria' })
   To add a word: add the same key to BOTH en and fil.
   ========================================================= */

const STRINGS = {
  en: {
    'common.age': 'Age {n}', 'common.approve': 'Approve', 'common.back': 'Back', 'common.cancel': 'Cancel', 'common.child': 'Child',
    'common.close': 'Close', 'common.confirm': 'Confirm', 'common.continue': 'Continue', 'common.date': 'Date', 'common.decline': 'Decline',
    'common.delete': 'Delete', 'common.edit': 'Edit', 'common.language': 'Language', 'common.offline': 'You are offline. You can still view saved information.',
    'common.program': 'Program', 'common.save': 'Save', 'common.seeAll': 'See all',

    'time.justNow': 'just now', 'time.minsAgo': '{n} min ago', 'time.hoursAgo': '{n} hr ago', 'time.daysAgo': '{n} days ago',
    'greet.morning': 'Good morning', 'greet.afternoon': 'Good afternoon', 'greet.evening': 'Good evening',

    'role.parent': 'Parent', 'role.therapist': 'Therapist', 'role.admin': 'Admin',
    'portal.parent': 'Parent portal', 'portal.therapist': 'Therapist portal', 'portal.admin': 'Admin portal',

    'nav.main': 'Main menu', 'nav.home': 'Home', 'nav.schedule': 'Schedule', 'nav.assistant': 'AI Assistant', 'nav.feedback': 'Feedback',
    'nav.profile': 'Profile', 'nav.today': 'Today', 'nav.notes': 'Session notes', 'nav.myChildren': 'My children', 'nav.dashboard': 'Dashboard',
    'nav.requests': 'Requests', 'nav.accounts': 'Accounts', 'nav.announcements': 'Announcements',

    'status.confirmed': 'Confirmed', 'status.completed': 'Completed', 'status.requested': 'Requested', 'status.cancel_requested': 'Cancellation pending',
    'status.cancelled': 'Cancelled', 'status.declined': 'Declined', 'status.pending': 'Pending', 'status.approved': 'Approved',
    'topic.service': 'Service', 'topic.therapist': 'Therapist', 'topic.schedule': 'Schedule', 'topic.facility': 'Facility', 'topic.app': 'App',
    'request.new': 'New session', 'request.cancel': 'Cancellation',
    'conflict.closedDay': 'the center is closed that day', 'conflict.outsideHours': 'outside center hours (8 AM–5 PM)', 'conflict.badTime': 'end time must be after start time',
    'conflict.childBusy': 'the child already has a session then', 'conflict.therapistBusy': 'the therapist is busy then',

    'form.required': 'This field is required.', 'form.phone': 'Enter a PH mobile number, e.g. 0917 123 4567.', 'form.emailTaken': 'This email is already used by another account.',

    'auth.heroTitle': 'Therapy schedules, notes and updates in one place.',
    'auth.heroBody': 'CareConnect replaces scattered Messenger and Facebook threads with one secure portal for parents, therapists and staff.',
    'auth.tagInstall': 'Install on your phone', 'auth.tagAI': 'AI assistant',
    'auth.welcome': 'Welcome back', 'auth.subtitle': 'Sign in to St. Jude Therapy Center.',
    'auth.email': 'Email', 'auth.password': 'Password', 'auth.remember': 'Keep me signed in', 'auth.forgot': 'Forgot password?',
    'auth.signIn': 'Sign in', 'auth.signOut': 'Sign out',
    'auth.noAccount': 'Accounts are created by the center. Ask the front desk if you don’t have one.',
    'auth.demoTitle': 'Demo accounts:', 'auth.demoHint': 'tap one to sign in.', 'auth.demoParent': 'Parent (Ana)', 'auth.demoTherapist': 'Therapist (Maria)', 'auth.demoAdmin': 'Admin',
    'auth.errRequired': 'Please enter your email and password.', 'auth.errWrong': 'Wrong email or password.', 'auth.errInactive': 'This account is deactivated. Please contact the center.',
    'auth.errEmail': 'Enter a valid email address.', 'auth.errNoAccount': 'No account uses this email.', 'auth.errExpired': 'Please start again.',
    'auth.errCode': 'That code is not correct.', 'auth.errPwShort': 'Use at least 8 characters.', 'auth.errPwMix': 'Use both letters and numbers.',
    'auth.errPwMatch': 'Passwords don’t match.', 'auth.errWrongCurrent': 'Your current password is not correct.',
    'auth.forgotTitle': 'Forgot password', 'auth.forgotBody': 'Enter your registered email address and we’ll send a 6-digit code.',
    'auth.registeredEmail': 'Registered email', 'auth.code': '6-digit code', 'auth.newPassword': 'New password', 'auth.confirmPassword': 'Confirm new password',
    'auth.pwRule': 'At least 8 characters, with letters and numbers.', 'auth.resetPassword': 'Reset password', 'auth.resetDone': 'Password updated.',
    'auth.codeSentDemo': 'Demo only: in the real app this code is emailed to you. Your code is {code}.',

    'notif.title': 'Notifications', 'notif.markRead': 'Mark all as read', 'notif.empty': 'No notifications yet.',

    'profile.title': 'My profile', 'profile.edit': 'Edit profile', 'profile.changePassword': 'Change password', 'profile.name': 'Name', 'profile.email': 'Email',
    'profile.phone': 'Contact number', 'profile.address': 'Address', 'profile.birthday': 'Birthday', 'profile.programs': 'Programs', 'profile.children': 'My children',
    'profile.saved': 'Profile saved.', 'profile.currentPassword': 'Current password',
    'profile.demoData': 'Demo data', 'profile.demoDataBody': 'All changes are saved in this browser only. Reset to bring back the original sample data.',
    'profile.resetData': 'Reset demo data', 'profile.resetConfirm': 'This deletes every change made in this browser and signs you out. Continue?',

    'parent.chooseChild': 'Choose a child', 'parent.viewing': 'Viewing', 'parent.noChildren': 'No children are linked to this account yet. Please contact the center.',
    'parent.nextSession': 'Next session', 'parent.with': 'with {name}', 'parent.addCalendar': 'Add to calendar', 'parent.manageSessions': 'Manage sessions',
    'parent.noUpcoming': 'No upcoming sessions.', 'parent.progress': 'Latest progress', 'parent.approvedByTherapist': 'reviewed by therapist',
    'parent.summaryFrom': 'From {name}’s session notes.', 'parent.noSummary': 'No progress summary yet. It will appear here after the therapist reviews it.',
    'parent.sessionsThisWeek': 'Sessions in the next 7 days', 'parent.updates': 'Updates from the center', 'parent.noUpdates': 'No announcements.',
    'parent.scheduleOf': '{name}’s schedule', 'parent.requestSession': 'Request a session', 'parent.upcoming': 'Upcoming', 'parent.past': 'Past sessions',
    'parent.cancel': 'Cancel', 'parent.tooLate': 'Less than 24 hours away. Call {phone} to cancel.',
    'parent.cancelTitle': 'Cancel this session?', 'parent.cancelReason': 'Reason for cancelling', 'parent.cancelNote': 'The center will review your request and notify you.',
    'parent.sendCancel': 'Send cancellation', 'parent.cancelSent': 'Cancellation sent. The center will confirm.',
    'parent.preferredTime': 'Preferred time', 'parent.anyTime': 'Any time', 'parent.mornings': 'Mornings', 'parent.afternoons': 'Afternoons',
    'parent.findSlots': 'Find open slots with AI', 'parent.slotIntro': 'Open slots with no conflicts, ranked by AI. Pick one:', 'parent.smartScheduling': 'smart scheduling',
    'parent.noSlots': 'No open slots found in the next 2 weeks. Try another time preference.', 'parent.sendRequest': 'Send request',
    'parent.requestSent': 'Request sent. The center will confirm it.', 'parent.slotTaken': 'Sorry, that slot was just taken. Please find slots again.',

    'chat.title': 'CareConnect Assistant', 'chat.greeting': 'Hi {name}! I can help with {kids}’s schedule, our programs, cancelling or requesting sessions, and progress updates. What would you like to know?',
    'chat.q1': 'When is {name}’s next session?', 'chat.q2': 'What is Playgroup Class?', 'chat.q3': 'How do I cancel a session?', 'chat.q4': 'How is {name} doing?',
    'chat.placeholder': 'Ask about schedules, programs or the center…', 'chat.send': 'Send',
    'chat.disclaimer': 'The assistant answers only from your children’s records and center information. It doesn’t give medical advice.',
    'ai.thinking': 'AI is working on it…', 'ai.typing': 'Typing…', 'ai.error': 'Something went wrong with the AI. Please try again.',

    'feedback.title': 'Feedback & concerns', 'feedback.rate': 'How was your experience?', 'feedback.stars': '{n} star(s)', 'feedback.topic': 'Topic',
    'feedback.message': 'Your message', 'feedback.placeholder': 'Tell us what went well or what we can improve.', 'feedback.anonymous': 'Send anonymously',
    'feedback.submit': 'Submit feedback', 'feedback.thanks': 'Thank you! The center will read your feedback.', 'feedback.errRating': 'Please choose a star rating.',
    'feedback.yours': 'Your past feedback',

    'therapist.hello': 'Hello, {name}', 'therapist.todayCount': 'Sessions today', 'therapist.weekCount': 'Sessions this week', 'therapist.notesDue': 'Notes to write',
    'therapist.todaySessions': 'Today’s sessions', 'therapist.noToday': 'No sessions today.', 'therapist.needsNotes': 'Sessions that need notes',
    'therapist.writeNotes': 'Write notes', 'therapist.notesDone': 'Notes done', 'therapist.notesTitle': 'Session notes', 'therapist.noRecent': 'No recent sessions yet.',
    'therapist.session': 'Session', 'therapist.yourNotes': 'Your notes (only staff can see these)',
    'therapist.notesPlaceholder': 'What did you work on? How did the child do? End with "Home:" and an activity for parents.',
    'therapist.saveNotes': 'Save notes', 'therapist.genSummary': 'Write parent summary with AI', 'therapist.notesSaved': 'Notes saved.',
    'therapist.errNotesFirst': 'Write your notes first.', 'therapist.summaryDraft': 'Parent summary (draft)',
    'therapist.summaryHint': 'Check and edit this before sending. Parents only see it after you approve.',
    'therapist.approveSend': 'Approve and send to parent', 'therapist.summarySent': 'Summary sent to the parent.', 'therapist.sentToParent': 'Sent to parent',
    'therapist.next': 'Next session', 'therapist.parent': 'Parent', 'therapist.noChildren': 'No children assigned yet.',

    'admin.overview': 'Center overview', 'admin.createSchedule': 'Create schedule', 'admin.createParent': 'Parent account', 'admin.createTherapist': 'Therapist account',
    'admin.sessionsToday': 'Sessions today', 'admin.pendingRequests': 'Pending requests', 'admin.newFeedback': 'New feedback (7 days)', 'admin.avgRating': 'Average rating',
    'admin.todaySessions': 'Today’s sessions', 'admin.noSessionsToday': 'No sessions today.', 'admin.waiting': 'Waiting for approval', 'admin.noPending': 'No pending requests.',
    'admin.tabPending': 'Pending', 'admin.tabHistory': 'History', 'admin.noHistory': 'No past requests yet.', 'admin.therapist': 'Therapist', 'admin.parent': 'Parent',
    'admin.reason': 'Reason', 'admin.conflictNow': 'This slot now has a conflict. Decline it or create a new schedule.',
    'admin.approvedToast': 'Approved. The parent was notified.', 'admin.declinedToast': 'Declined. The parent was notified.',
    'admin.prevWeek': 'Previous week', 'admin.nextWeek': 'Next week', 'admin.thisWeek': 'This week', 'admin.allTherapists': 'All therapists',
    'admin.cancelSession': 'Cancel session', 'admin.sessionCancelled': 'Session cancelled. The parent was notified.',
    'admin.start': 'Start time', 'admin.end': 'End time', 'admin.repeat': 'Repeat', 'admin.once': 'Just once', 'admin.weeks': 'Weekly for {n} weeks',
    'admin.suggestAI': 'Suggest a slot with AI', 'admin.aiFilled': 'The form was filled in for you.', 'admin.saveSchedule': 'Save schedule',
    'admin.scheduleSaved': '{n} session(s) scheduled.',
    'admin.parents': 'Parents', 'admin.therapists': 'Therapists', 'admin.search': 'Search name or child', 'admin.childrenCol': 'Children', 'admin.status': 'Status',
    'admin.active': 'Active', 'admin.inactive': 'Inactive', 'admin.activate': 'Activate', 'admin.deactivate': 'Deactivate', 'admin.addChild': 'Add child',
    'admin.addChildTo': 'Add a child to {name}', 'admin.weekLoad': 'Sessions this week',
    'admin.parentInfo': 'Parent information', 'admin.childInfo': 'Child information', 'admin.loginInfo': 'Login information',
    'admin.firstName': 'First name', 'admin.lastName': 'Last name', 'admin.fullName': 'Full name', 'admin.childFirst': 'Child first name', 'admin.childLast': 'Child last name',
    'admin.age': 'Age', 'admin.diagnosis': 'Diagnosis status', 'admin.errProgram': 'Choose at least one program.', 'admin.handles': 'Programs handled',
    'admin.createAccount': 'Create account', 'admin.accountCreated': 'Account created.', 'admin.childAdded': 'Child added.',
    'admin.moreChildrenLater': 'You can add more children from the Accounts list.',
    'admin.feedbackSummary': 'Feedback summary', 'admin.responses': '{n} responses', 'admin.byTopic': 'By topic', 'admin.recentFeedback': 'All feedback',
    'admin.allTopics': 'All topics', 'admin.noMatch': 'No accounts match your search.', 'admin.anonymous': 'Anonymous', 'admin.noFeedback': 'No feedback yet.',
    'parent.therapists': 'Therapists', 'parent.qaRequest': 'Request', 'parent.qaAsk': 'Ask AI', 'parent.qaCalendar': 'Add to calendar', 'parent.attendedMonth': 'Attended this month', 'parent.thisWeek': 'This week', 'parent.openCalendar': 'Open calendar',
    'view.label': 'View', 'view.list': 'List', 'view.calendar': 'Calendar', 'view.cards': 'Cards',
    'chat.subtitle': 'Ask about schedules, programs and progress.', 'chat.knows': 'What I know about', 'chat.canHelp': 'I can help with',
    'chat.help1': 'Your children\'s next sessions and schedule', 'chat.help2': 'Their latest progress summaries', 'chat.help3': 'Center programs, hours and policies',
    'feedback.intro': 'Tell us how we are doing. Your feedback helps the center improve.', 'feedback.none': 'You haven\'t sent feedback yet.',
    'therapist.pickSession': 'Pick a session to write or edit its notes.', 'therapist.summaryEmptyTitle': 'Parent summary', 'therapist.summaryEmpty': 'Write your notes, then tap "Write parent summary with AI". You can edit the draft before sending it to the parent.',
    'therapist.nSessions': '{n} session(s)', 'therapist.noWeek': 'No sessions this week.', 'therapist.allNotesDone': 'All notes are done.',
    'land.fbEyebrow': 'What parents say', 'land.fbReviews': 'parent reviews', 'land.reviews': 'Reviews', 'land.fbTitle': 'Families who grow with us', 'land.fbAnon': 'Parent at St. Jude', 'land.fbParentOf': 'Parent of {name}',
    'nav.menu': 'Menu', 'nav.inquiries': 'Inquiries', 'admin.newInquiries': 'New inquiries', 'common.create': 'Create', 'therapist.addNote': 'Add session note',
    'inq.status.new': 'New', 'inq.status.replied': 'Replied', 'inq.status.read': 'Read', 'inq.all': 'All',
    'inq.topic.assessment': 'Assessment schedule', 'inq.topic.services': 'Services and programs', 'inq.topic.fees': 'Fees', 'inq.topic.enrollment': 'Enrollment', 'inq.topic.other': 'Other',
    'inq.adminHint': 'Questions sent by families from the public page. They don\'t need an account.', 'inq.empty': 'No inquiries here.',
    'inq.childAge': "Child's age", 'inq.reply': 'Reply', 'inq.replyAgain': 'Reply again', 'inq.markRead': 'Mark as read', 'inq.markUnread': 'Mark as unread',
    'inq.replyTo': 'Reply to {name}', 'inq.yourReply': 'Your reply', 'inq.sendReply': 'Save and open email',
    'inq.replyHint': 'There is no email server yet, so this saves your reply, marks the inquiry Replied, and opens your email app with the reply filled in.',
    'inq.replied': 'Reply saved. Inquiry marked Replied.',

    'land.about': 'About', 'land.programs': 'Programs', 'land.how': 'How it works', 'land.contact': 'Contact', 'land.sendInquiry': 'Send an inquiry',
    'land.pill': 'Now accepting new assessments', 'land.h1a': 'Every child grows at their own pace.', 'land.h1b': 'We grow with them.',
    'land.lead': 'Speech, behavior and school readiness programs for children, with therapists and parents working as one team.',
    'land.ctaAssess': 'Ask about an assessment', 'land.ctaPrograms': 'See our programs',
    'land.statSince': 'Serving families since', 'land.statPrograms': 'Therapy programs', 'land.statPlans': 'Individualized plans',
    'land.loginSub': 'Log in to see sessions, notes and progress.', 'land.notEnrolled': 'Not enrolled yet?', 'land.askUs': 'Ask us a question',
    'land.aboutEyebrow': 'About the center', 'land.aboutTitle': 'A warm place to learn, play and grow',
    'land.aboutBody': '{name} helps children build communication, behavior and learning skills through play-based, evidence-based therapy. We start with an assessment, then build a plan around your child.',
    'land.f1t': 'Individualized plans', 'land.f1d': 'Goals set together with you after the assessment.',
    'land.f2t': 'Caring therapists', 'land.f2d': 'Dedicated therapists who know your child by name.',
    'land.f3t': 'CareConnect app', 'land.f3d': 'Book, cancel and follow progress from your phone.',
    'land.floatT': 'Parents get updates', 'land.floatD': 'after every session',
    'land.progEyebrow': 'Our programs', 'land.progTitle': 'Support for every stage', 'land.progSub': "Not sure which one fits? Send an inquiry and we'll guide you.", 'land.inquire': 'Inquire',
    'land.howEyebrow': 'How it works', 'land.howTitle': 'Getting started is simple',
    'land.s1t': 'Send an inquiry', 'land.s1d': 'Tell us about your child and what you would like to know.',
    'land.s2t': 'Book an assessment', 'land.s2d': 'Our team replies with available assessment schedules.',
    'land.s3t': 'Start the program', 'land.s3d': 'Get your CareConnect account and follow progress every week.',
    'land.inqEyebrow': 'Inquiries', 'land.inqTitle': 'Have a question? Ask us.', 'land.inqLead': 'No account needed. Our admin team usually replies within 1 to 2 working days.',
    'land.hours': 'Monday to Saturday, 8:00 AM to 5:00 PM', 'land.topicQ': 'What is this about?',
    'land.name': 'Your name', 'land.childAge': "Child's age (optional)", 'land.email': 'Email', 'land.phone': 'Phone (optional)', 'land.message': 'Message',
    'land.agePh': 'e.g. 4 years old', 'land.msgPh': 'Hi! When is the next available assessment schedule?', 'land.send': 'Send inquiry',
    'land.sentTitle': 'Thank you, {name}!', 'land.sentBody': 'Your inquiry was sent. We will reply to {email} within 1 to 2 working days.', 'land.sendAnother': 'Send another question',
    'land.invalidEmail': 'Enter a valid email address.', 'land.photos': 'Photos from Unsplash', 'land.placeholderNote': 'Contact details are sample data.',
    'admin.newAnnouncement': 'New announcement', 'admin.annEnglish': 'Announcement (English)', 'admin.annFilipino': 'Announcement (Filipino, optional)',
    'admin.annHint': 'All parents get a notification.', 'admin.post': 'Post', 'admin.posted': 'Posted announcements', 'admin.annPosted': 'Announcement posted.',
    'admin.annDeleteConfirm': 'Delete this announcement?'
  },

  fil: {
    'common.age': '{n} taong gulang', 'common.approve': 'Aprubahan', 'common.back': 'Bumalik', 'common.cancel': 'Kanselahin', 'common.child': 'Bata',
    'common.close': 'Isara', 'common.confirm': 'Kumpirmahin', 'common.continue': 'Magpatuloy', 'common.date': 'Petsa', 'common.decline': 'Tanggihan',
    'common.delete': 'Burahin', 'common.edit': 'I-edit', 'common.language': 'Wika', 'common.offline': 'Offline ka. Makikita mo pa rin ang naka-save na impormasyon.',
    'common.program': 'Programa', 'common.save': 'I-save', 'common.seeAll': 'Tingnan lahat',

    'time.justNow': 'ngayon lang', 'time.minsAgo': '{n} minuto ang nakalipas', 'time.hoursAgo': '{n} oras ang nakalipas', 'time.daysAgo': '{n} araw ang nakalipas',
    'greet.morning': 'Magandang umaga', 'greet.afternoon': 'Magandang hapon', 'greet.evening': 'Magandang gabi',

    'role.parent': 'Magulang', 'role.therapist': 'Therapist', 'role.admin': 'Admin',
    'portal.parent': 'Portal ng magulang', 'portal.therapist': 'Portal ng therapist', 'portal.admin': 'Portal ng admin',

    'nav.main': 'Pangunahing menu', 'nav.home': 'Home', 'nav.schedule': 'Iskedyul', 'nav.assistant': 'AI Assistant', 'nav.feedback': 'Puna',
    'nav.profile': 'Profile', 'nav.today': 'Ngayon', 'nav.notes': 'Tala ng sesyon', 'nav.myChildren': 'Aking mga bata', 'nav.dashboard': 'Dashboard',
    'nav.requests': 'Mga kahilingan', 'nav.accounts': 'Mga account', 'nav.announcements': 'Mga anunsyo',

    'status.confirmed': 'Kumpirmado', 'status.completed': 'Tapos na', 'status.requested': 'Hinihiling', 'status.cancel_requested': 'Hinihintay ang pagkansela',
    'status.cancelled': 'Kanselado', 'status.declined': 'Tinanggihan', 'status.pending': 'Naghihintay', 'status.approved': 'Aprubado',
    'topic.service': 'Serbisyo', 'topic.therapist': 'Therapist', 'topic.schedule': 'Iskedyul', 'topic.facility': 'Pasilidad', 'topic.app': 'App',
    'request.new': 'Bagong sesyon', 'request.cancel': 'Pagkansela',
    'conflict.closedDay': 'sarado ang center sa araw na iyon', 'conflict.outsideHours': 'labas sa oras ng center (8 AM–5 PM)', 'conflict.badTime': 'dapat mas huli ang oras ng pagtatapos',
    'conflict.childBusy': 'may sesyon na ang bata sa oras na iyon', 'conflict.therapistBusy': 'may ibang sesyon ang therapist sa oras na iyon',

    'form.required': 'Kailangang punan ito.', 'form.phone': 'Maglagay ng PH mobile number, hal. 0917 123 4567.', 'form.emailTaken': 'Ginagamit na ng ibang account ang email na ito.',

    'auth.heroTitle': 'Iskedyul, tala at balita ng therapy sa iisang lugar.',
    'auth.heroBody': 'Pinapalitan ng CareConnect ang magkakahiwalay na Messenger at Facebook gamit ang isang ligtas na portal para sa magulang, therapist at staff.',
    'auth.tagInstall': 'I-install sa iyong phone', 'auth.tagAI': 'AI assistant',
    'auth.welcome': 'Maligayang pagbabalik', 'auth.subtitle': 'Mag-sign in sa St. Jude Therapy Center.',
    'auth.email': 'Email', 'auth.password': 'Password', 'auth.remember': 'Manatiling naka-sign in', 'auth.forgot': 'Nakalimutan ang password?',
    'auth.signIn': 'Mag-sign in', 'auth.signOut': 'Mag-sign out',
    'auth.noAccount': 'Ang center ang gumagawa ng mga account. Magtanong sa front desk kung wala ka pa nito.',
    'auth.demoTitle': 'Mga demo account:', 'auth.demoHint': 'pindutin para mag-sign in.', 'auth.demoParent': 'Magulang (Ana)', 'auth.demoTherapist': 'Therapist (Maria)', 'auth.demoAdmin': 'Admin',
    'auth.errRequired': 'Ilagay ang iyong email at password.', 'auth.errWrong': 'Mali ang email o password.', 'auth.errInactive': 'Naka-deactivate ang account na ito. Makipag-ugnayan sa center.',
    'auth.errEmail': 'Maglagay ng tamang email address.', 'auth.errNoAccount': 'Walang account na gumagamit ng email na ito.', 'auth.errExpired': 'Pakiulit mula sa simula.',
    'auth.errCode': 'Mali ang code.', 'auth.errPwShort': 'Gumamit ng hindi bababa sa 8 character.', 'auth.errPwMix': 'Gumamit ng letra at numero.',
    'auth.errPwMatch': 'Hindi magkapareho ang password.', 'auth.errWrongCurrent': 'Mali ang kasalukuyang password.',
    'auth.forgotTitle': 'Nakalimutan ang password', 'auth.forgotBody': 'Ilagay ang iyong rehistradong email at magpapadala kami ng 6-digit na code.',
    'auth.registeredEmail': 'Rehistradong email', 'auth.code': '6-digit na code', 'auth.newPassword': 'Bagong password', 'auth.confirmPassword': 'Ulitin ang bagong password',
    'auth.pwRule': 'Hindi bababa sa 8 character, may letra at numero.', 'auth.resetPassword': 'I-reset ang password', 'auth.resetDone': 'Na-update ang password.',
    'auth.codeSentDemo': 'Para sa demo lang: sa totoong app, ipapadala ang code sa iyong email. Ang code mo ay {code}.',

    'notif.title': 'Mga abiso', 'notif.markRead': 'Markahang nabasa lahat', 'notif.empty': 'Wala pang abiso.',

    'profile.title': 'Aking profile', 'profile.edit': 'I-edit ang profile', 'profile.changePassword': 'Palitan ang password', 'profile.name': 'Pangalan', 'profile.email': 'Email',
    'profile.phone': 'Contact number', 'profile.address': 'Address', 'profile.birthday': 'Kaarawan', 'profile.programs': 'Mga programa', 'profile.children': 'Aking mga anak',
    'profile.saved': 'Na-save ang profile.', 'profile.currentPassword': 'Kasalukuyang password',
    'profile.demoData': 'Demo data', 'profile.demoDataBody': 'Naka-save lang sa browser na ito ang lahat ng pagbabago. I-reset para ibalik ang orihinal na sample data.',
    'profile.resetData': 'I-reset ang demo data', 'profile.resetConfirm': 'Mabubura ang lahat ng pagbabago sa browser na ito at ma-sign out ka. Ituloy?',

    'parent.chooseChild': 'Pumili ng anak', 'parent.viewing': 'Tinitingnan', 'parent.noChildren': 'Wala pang batang naka-link sa account na ito. Makipag-ugnayan sa center.',
    'parent.nextSession': 'Susunod na sesyon', 'parent.with': 'kasama si {name}', 'parent.addCalendar': 'Idagdag sa kalendaryo', 'parent.manageSessions': 'Pamahalaan ang sesyon',
    'parent.noUpcoming': 'Walang paparating na sesyon.', 'parent.progress': 'Pinakabagong progreso', 'parent.approvedByTherapist': 'sinuri ng therapist',
    'parent.summaryFrom': 'Mula sa tala ng sesyon ni {name}.', 'parent.noSummary': 'Wala pang buod ng progreso. Lalabas ito dito kapag nasuri na ng therapist.',
    'parent.sessionsThisWeek': 'Sesyon sa susunod na 7 araw', 'parent.updates': 'Balita mula sa center', 'parent.noUpdates': 'Walang anunsyo.',
    'parent.scheduleOf': 'Iskedyul ni {name}', 'parent.requestSession': 'Humiling ng sesyon', 'parent.upcoming': 'Paparating', 'parent.past': 'Mga nakaraang sesyon',
    'parent.cancel': 'Kanselahin', 'parent.tooLate': 'Wala nang 24 oras bago ito. Tumawag sa {phone} para magkansela.',
    'parent.cancelTitle': 'Kanselahin ang sesyon na ito?', 'parent.cancelReason': 'Dahilan ng pagkansela', 'parent.cancelNote': 'Susuriin ng center ang iyong hiling at aabisuhan ka.',
    'parent.sendCancel': 'Ipadala ang pagkansela', 'parent.cancelSent': 'Naipadala ang pagkansela. Kukumpirmahin ito ng center.',
    'parent.preferredTime': 'Gustong oras', 'parent.anyTime': 'Kahit anong oras', 'parent.mornings': 'Umaga', 'parent.afternoons': 'Hapon',
    'parent.findSlots': 'Maghanap ng bakanteng oras gamit ang AI', 'parent.slotIntro': 'Mga bakanteng oras na walang banggaan, inayos ng AI. Pumili ng isa:', 'parent.smartScheduling': 'matalinong pag-iskedyul',
    'parent.noSlots': 'Walang bakanteng oras sa susunod na 2 linggo. Subukan ang ibang oras.', 'parent.sendRequest': 'Ipadala ang kahilingan',
    'parent.requestSent': 'Naipadala ang kahilingan. Kukumpirmahin ito ng center.', 'parent.slotTaken': 'Paumanhin, nakuha na ang oras na iyon. Maghanap ulit.',

    'chat.title': 'CareConnect Assistant', 'chat.greeting': 'Kumusta {name}! Matutulungan kita sa iskedyul ni {kids}, mga programa, pagkansela o paghiling ng sesyon, at progreso. Ano ang gusto mong malaman?',
    'chat.q1': 'Kailan ang susunod na sesyon ni {name}?', 'chat.q2': 'Ano ang Playgroup Class?', 'chat.q3': 'Paano magkansela ng sesyon?', 'chat.q4': 'Kumusta si {name}?',
    'chat.placeholder': 'Magtanong tungkol sa iskedyul, programa o center…', 'chat.send': 'Ipadala',
    'chat.disclaimer': 'Sumasagot lang ang assistant batay sa record ng iyong mga anak at impormasyon ng center. Hindi ito nagbibigay ng payong medikal.',
    'ai.thinking': 'Ginagawa ito ng AI…', 'ai.typing': 'Nagta-type…', 'ai.error': 'Nagkaproblema sa AI. Pakisubukan ulit.',

    'feedback.title': 'Puna at alalahanin', 'feedback.rate': 'Kumusta ang iyong karanasan?', 'feedback.stars': '{n} bituin', 'feedback.topic': 'Paksa',
    'feedback.message': 'Iyong mensahe', 'feedback.placeholder': 'Sabihin kung ano ang maayos o ano ang puwede naming pagbutihin.', 'feedback.anonymous': 'Ipadala nang hindi nagpapakilala',
    'feedback.submit': 'Ipadala ang puna', 'feedback.thanks': 'Salamat! Babasahin ng center ang iyong puna.', 'feedback.errRating': 'Pumili ng bilang ng bituin.',
    'feedback.yours': 'Mga naipadala mong puna',

    'therapist.hello': 'Kumusta, {name}', 'therapist.todayCount': 'Sesyon ngayon', 'therapist.weekCount': 'Sesyon ngayong linggo', 'therapist.notesDue': 'Talang isusulat',
    'therapist.todaySessions': 'Mga sesyon ngayon', 'therapist.noToday': 'Walang sesyon ngayon.', 'therapist.needsNotes': 'Mga sesyong kailangan ng tala',
    'therapist.writeNotes': 'Sumulat ng tala', 'therapist.notesDone': 'May tala na', 'therapist.notesTitle': 'Tala ng sesyon', 'therapist.noRecent': 'Wala pang kamakailang sesyon.',
    'therapist.session': 'Sesyon', 'therapist.yourNotes': 'Iyong tala (staff lang ang nakakakita)',
    'therapist.notesPlaceholder': 'Ano ang ginawa? Kumusta ang bata? Tapusin sa "Home:" at isang gawain para sa magulang.',
    'therapist.saveNotes': 'I-save ang tala', 'therapist.genSummary': 'Isulat ang buod para sa magulang gamit ang AI', 'therapist.notesSaved': 'Na-save ang tala.',
    'therapist.errNotesFirst': 'Isulat muna ang iyong tala.', 'therapist.summaryDraft': 'Buod para sa magulang (draft)',
    'therapist.summaryHint': 'Suriin at i-edit bago ipadala. Makikita lang ito ng magulang kapag inaprubahan mo.',
    'therapist.approveSend': 'Aprubahan at ipadala sa magulang', 'therapist.summarySent': 'Naipadala ang buod sa magulang.', 'therapist.sentToParent': 'Naipadala sa magulang',
    'therapist.next': 'Susunod na sesyon', 'therapist.parent': 'Magulang', 'therapist.noChildren': 'Wala pang batang naka-assign.',

    'admin.overview': 'Buod ng center', 'admin.createSchedule': 'Gumawa ng iskedyul', 'admin.createParent': 'Account ng magulang', 'admin.createTherapist': 'Account ng therapist',
    'admin.sessionsToday': 'Sesyon ngayon', 'admin.pendingRequests': 'Naghihintay na kahilingan', 'admin.newFeedback': 'Bagong puna (7 araw)', 'admin.avgRating': 'Karaniwang rating',
    'admin.todaySessions': 'Mga sesyon ngayon', 'admin.noSessionsToday': 'Walang sesyon ngayon.', 'admin.waiting': 'Naghihintay ng pag-apruba', 'admin.noPending': 'Walang naghihintay na kahilingan.',
    'admin.tabPending': 'Naghihintay', 'admin.tabHistory': 'Kasaysayan', 'admin.noHistory': 'Wala pang nakaraang kahilingan.', 'admin.therapist': 'Therapist', 'admin.parent': 'Magulang',
    'admin.reason': 'Dahilan', 'admin.conflictNow': 'May banggaan na sa oras na ito. Tanggihan o gumawa ng bagong iskedyul.',
    'admin.approvedToast': 'Inaprubahan. Naabisuhan ang magulang.', 'admin.declinedToast': 'Tinanggihan. Naabisuhan ang magulang.',
    'admin.prevWeek': 'Nakaraang linggo', 'admin.nextWeek': 'Susunod na linggo', 'admin.thisWeek': 'Ngayong linggo', 'admin.allTherapists': 'Lahat ng therapist',
    'admin.cancelSession': 'Kanselahin ang sesyon', 'admin.sessionCancelled': 'Kanselado ang sesyon. Naabisuhan ang magulang.',
    'admin.start': 'Oras ng simula', 'admin.end': 'Oras ng tapos', 'admin.repeat': 'Ulitin', 'admin.once': 'Isang beses lang', 'admin.weeks': 'Lingguhan sa loob ng {n} linggo',
    'admin.suggestAI': 'Magmungkahi ng oras gamit ang AI', 'admin.aiFilled': 'Napunan na ang form para sa iyo.', 'admin.saveSchedule': 'I-save ang iskedyul',
    'admin.scheduleSaved': '{n} sesyon ang naiskedyul.',
    'admin.parents': 'Mga magulang', 'admin.therapists': 'Mga therapist', 'admin.search': 'Hanapin ang pangalan o bata', 'admin.childrenCol': 'Mga anak', 'admin.status': 'Status',
    'admin.active': 'Aktibo', 'admin.inactive': 'Hindi aktibo', 'admin.activate': 'I-activate', 'admin.deactivate': 'I-deactivate', 'admin.addChild': 'Magdagdag ng anak',
    'admin.addChildTo': 'Magdagdag ng anak kay {name}', 'admin.weekLoad': 'Sesyon ngayong linggo',
    'admin.parentInfo': 'Impormasyon ng magulang', 'admin.childInfo': 'Impormasyon ng bata', 'admin.loginInfo': 'Impormasyon sa pag-login',
    'admin.firstName': 'Pangalan', 'admin.lastName': 'Apelyido', 'admin.fullName': 'Buong pangalan', 'admin.childFirst': 'Pangalan ng bata', 'admin.childLast': 'Apelyido ng bata',
    'admin.age': 'Edad', 'admin.diagnosis': 'Diagnosis', 'admin.errProgram': 'Pumili ng kahit isang programa.', 'admin.handles': 'Mga hawak na programa',
    'admin.createAccount': 'Gumawa ng account', 'admin.accountCreated': 'Nagawa ang account.', 'admin.childAdded': 'Naidagdag ang bata.',
    'admin.moreChildrenLater': 'Puwede kang magdagdag ng iba pang anak mula sa listahan ng Mga account.',
    'admin.feedbackSummary': 'Buod ng puna', 'admin.responses': '{n} sagot', 'admin.byTopic': 'Ayon sa paksa', 'admin.recentFeedback': 'Lahat ng puna',
    'admin.allTopics': 'Lahat ng paksa', 'admin.noMatch': 'Walang account na tugma sa hinahanap mo.', 'admin.anonymous': 'Hindi nagpakilala', 'admin.noFeedback': 'Wala pang puna.',
    'parent.therapists': 'Mga therapist', 'parent.qaRequest': 'Humiling', 'parent.qaAsk': 'Tanungin ang AI', 'parent.qaCalendar': 'Idagdag sa kalendaryo', 'parent.attendedMonth': 'Dinaluhan ngayong buwan', 'parent.thisWeek': 'Ngayong linggo', 'parent.openCalendar': 'Buksan ang kalendaryo',
    'view.label': 'Tingnan', 'view.list': 'Listahan', 'view.calendar': 'Kalendaryo', 'view.cards': 'Cards',
    'chat.subtitle': 'Magtanong tungkol sa iskedyul, programa at progreso.', 'chat.knows': 'Ang alam ko tungkol kay', 'chat.canHelp': 'Matutulungan kita sa',
    'chat.help1': 'Mga susunod na sesyon at iskedyul ng iyong mga anak', 'chat.help2': 'Ang pinakabagong buod ng kanilang progreso', 'chat.help3': 'Mga programa, oras at patakaran ng center',
    'feedback.intro': 'Sabihin sa amin kung kumusta kami. Nakakatulong ang puna mo para gumanda ang center.', 'feedback.none': 'Wala ka pang naipadalang puna.',
    'therapist.pickSession': 'Pumili ng sesyon para isulat o i-edit ang tala.', 'therapist.summaryEmptyTitle': 'Buod para sa magulang', 'therapist.summaryEmpty': 'Isulat ang tala, saka pindutin ang "Isulat ang buod para sa magulang gamit ang AI". Maaari mo itong i-edit bago ipadala.',
    'therapist.nSessions': '{n} sesyon', 'therapist.noWeek': 'Walang sesyon ngayong linggo.', 'therapist.allNotesDone': 'Tapos na ang lahat ng tala.',
    'land.fbEyebrow': 'Sabi ng mga magulang', 'land.fbReviews': 'review ng magulang', 'land.reviews': 'Mga review', 'land.fbTitle': 'Mga pamilyang kasama naming lumalaki', 'land.fbAnon': 'Magulang sa St. Jude', 'land.fbParentOf': 'Magulang ni {name}',
    'nav.menu': 'Menu', 'nav.inquiries': 'Mga tanong', 'admin.newInquiries': 'Bagong tanong', 'common.create': 'Gumawa', 'therapist.addNote': 'Magdagdag ng tala',
    'inq.status.new': 'Bago', 'inq.status.replied': 'Nasagot na', 'inq.status.read': 'Nabasa na', 'inq.all': 'Lahat',
    'inq.topic.assessment': 'Iskedyul ng assessment', 'inq.topic.services': 'Mga serbisyo at programa', 'inq.topic.fees': 'Bayad', 'inq.topic.enrollment': 'Pag-enroll', 'inq.topic.other': 'Iba pa',
    'inq.adminHint': 'Mga tanong mula sa mga pamilya sa pampublikong page. Hindi nila kailangan ng account.', 'inq.empty': 'Walang tanong dito.',
    'inq.childAge': 'Edad ng bata', 'inq.reply': 'Sumagot', 'inq.replyAgain': 'Sumagot muli', 'inq.markRead': 'Markahang nabasa', 'inq.markUnread': 'Markahang hindi pa nabasa',
    'inq.replyTo': 'Sagot kay {name}', 'inq.yourReply': 'Iyong sagot', 'inq.sendReply': 'I-save at buksan ang email',
    'inq.replyHint': 'Wala pang email server, kaya ise-save ang sagot, mamarkahang Nasagot na, at bubuksan ang email app mo na may laman nang sagot.',
    'inq.replied': 'Na-save ang sagot. Minarkahang Nasagot na.',

    'land.about': 'Tungkol', 'land.programs': 'Mga programa', 'land.how': 'Paano magsimula', 'land.contact': 'Kontak', 'land.sendInquiry': 'Magtanong',
    'land.pill': 'Tumatanggap na ng bagong assessment', 'land.h1a': 'Bawat bata ay may sariling bilis.', 'land.h1b': 'Kasama ninyo kami sa paglaki.',
    'land.lead': 'Mga programa sa pagsasalita, pag-uugali at kahandaan sa paaralan, kung saan magkatuwang ang therapist at magulang.',
    'land.ctaAssess': 'Magtanong tungkol sa assessment', 'land.ctaPrograms': 'Tingnan ang mga programa',
    'land.statSince': 'Naglilingkod mula', 'land.statPrograms': 'Mga programa', 'land.statPlans': 'Planong para sa bawat bata',
    'land.loginSub': 'Mag-log in para makita ang sesyon, tala at progreso.', 'land.notEnrolled': 'Hindi pa naka-enroll?', 'land.askUs': 'Magtanong sa amin',
    'land.aboutEyebrow': 'Tungkol sa center', 'land.aboutTitle': 'Isang magiliw na lugar para matuto, maglaro at lumaki',
    'land.aboutBody': 'Tinutulungan ng {name} ang mga bata na mapaunlad ang pakikipag-usap, pag-uugali at pagkatuto sa pamamagitan ng therapy na nakabatay sa laro at ebidensya. Nagsisimula kami sa assessment, saka gagawa ng plano para sa inyong anak.',
    'land.f1t': 'Planong para sa bawat bata', 'land.f1d': 'Mga layuning binuo kasama ninyo pagkatapos ng assessment.',
    'land.f2t': 'Mapagmalasakit na therapist', 'land.f2d': 'Mga therapist na kilala ang inyong anak.',
    'land.f3t': 'CareConnect app', 'land.f3d': 'Mag-book, mag-cancel at subaybayan ang progreso sa phone.',
    'land.floatT': 'May update ang magulang', 'land.floatD': 'pagkatapos ng bawat sesyon',
    'land.progEyebrow': 'Mga programa', 'land.progTitle': 'Suporta sa bawat yugto', 'land.progSub': 'Hindi sigurado kung alin ang bagay? Magtanong at gagabayan namin kayo.', 'land.inquire': 'Magtanong',
    'land.howEyebrow': 'Paano magsimula', 'land.howTitle': 'Madali lang magsimula',
    'land.s1t': 'Magpadala ng tanong', 'land.s1d': 'Ikuwento ang tungkol sa inyong anak at ang gusto ninyong malaman.',
    'land.s2t': 'Mag-book ng assessment', 'land.s2d': 'Sasagot ang aming team kasama ang mga bakanteng iskedyul.',
    'land.s3t': 'Simulan ang programa', 'land.s3d': 'Kunin ang CareConnect account at subaybayan ang progreso linggo-linggo.',
    'land.inqEyebrow': 'Mga tanong', 'land.inqTitle': 'May tanong? Itanong sa amin.', 'land.inqLead': 'Hindi kailangan ng account. Karaniwang sumasagot ang admin sa loob ng 1 hanggang 2 araw ng trabaho.',
    'land.hours': 'Lunes hanggang Sabado, 8:00 AM hanggang 5:00 PM', 'land.topicQ': 'Tungkol saan ito?',
    'land.name': 'Pangalan mo', 'land.childAge': 'Edad ng bata (opsyonal)', 'land.email': 'Email', 'land.phone': 'Telepono (opsyonal)', 'land.message': 'Mensahe',
    'land.agePh': 'hal. 4 na taon', 'land.msgPh': 'Hello po! Kailan ang susunod na bakanteng iskedyul ng assessment?', 'land.send': 'Ipadala',
    'land.sentTitle': 'Salamat, {name}!', 'land.sentBody': 'Naipadala na ang tanong mo. Sasagot kami sa {email} sa loob ng 1 hanggang 2 araw ng trabaho.', 'land.sendAnother': 'Magpadala ng isa pang tanong',
    'land.invalidEmail': 'Maglagay ng tamang email address.', 'land.photos': 'Mga larawan mula sa Unsplash', 'land.placeholderNote': 'Sample lamang ang kontak na detalye.',
    'admin.newAnnouncement': 'Bagong anunsyo', 'admin.annEnglish': 'Anunsyo (English)', 'admin.annFilipino': 'Anunsyo (Filipino, opsyonal)',
    'admin.annHint': 'Makakatanggap ng abiso ang lahat ng magulang.', 'admin.post': 'I-post', 'admin.posted': 'Mga naka-post na anunsyo', 'admin.annPosted': 'Na-post ang anunsyo.',
    'admin.annDeleteConfirm': 'Burahin ang anunsyong ito?'
  }
};

const I18n = {
  lang: localStorage.getItem('careconnect-lang') === 'fil' ? 'fil' : 'en',

  t(key, vars = {}) {
    let text = STRINGS[this.lang][key] ?? STRINGS.en[key];
    if (text === undefined) {
      console.warn('Missing text for', key);
      return key;
    }
    Object.entries(vars).forEach(([k, v]) => { text = text.split('{' + k + '}').join(v); });
    return text;
  },

  setLang(lang) {
    this.lang = lang === 'fil' ? 'fil' : 'en';
    localStorage.setItem('careconnect-lang', this.lang);
  },

  /** For data saved in both languages, like { en: '...', fil: '...' }. Plain strings pass through. */
  pick(value) {
    if (value && typeof value === 'object') return value[this.lang] || value.en || '';
    return value || '';
  }
};
