NoticeBoard/
  ├── src/
  │   ├── screens/
  │   │   ├── common/
  │   │   │   ├── SplashScreen.js
  │   │   │   ├── UserTypeSelectionScreen.js
  │   │   │   ├── LanguageSelectionScreen.js
  │   │   │
  │   │   ├── student/
  │   │   │   ├── StudentLoginScreen.js
  │   │   │   ├── StudentSignupScreen.js
  │   │   │   ├── StudentDashboardScreen.js
  │   │   │   ├── NoticeDetailScreen.js
  │   │   │   ├── NotificationsScreen.js
  │   │   │   ├── ReactionPopup.js
  │   │   │
  │   │   ├── lecturer/
  │   │   │   ├── LecturerLoginScreen.js
  │   │   │   ├── LecturerSignupScreen.js
  │   │   │   ├── LecturerDashboardScreen.js
  │   │   │   ├── CreateNoticeScreen.js
  │   │   │   ├── NoticePreviewScreen.js
  │   │   │   ├── MyNoticesScreen.js
  │   │   │
  │   │   ├── hod/
  │   │   │   ├── HODLoginScreen.js
  │   │   │   ├── HODSignupScreen.js
  │   │   │   ├── HODDashboardScreen.js
  │   │   │   ├── PendingApprovalsScreen.js
  │   │   │   ├── NoticeApprovalScreen.js
  │   │   │   ├── ApprovedNoticesScreen.js
  │   │   │   ├── RejectedNoticesScreen.js
  │   │   │   ├── HODCreateNoticeScreen.js
  │   │   │   ├── HODNoticePreviewScreen.js
  │   │   │
  │   ├── components/   # UI reusable components (buttons, inputs, notice card etc.)
  │   ├── navigation/   # Stack/Tab navigation setup
  │   ├── assets/       # images, icons, fonts
  │   ├── constants/    # colors, styles, config
  │   ├── utils/        # helpers (multilingual, api, validators)
  │   └── services/     # API calls (auth, notice, approvals)
  │
  ├── App.js
  ├── package.json



  #!/bin/bash

# Base src folder
mkdir -p src/{screens/{common,student,lecturer,hod},components,navigation,assets,constants,utils,services}

# Common screens
touch src/screens/common/{SplashScreen.js,UserTypeSelectionScreen.js,LanguageSelectionScreen.js}

# Student screens
touch src/screens/student/{StudentLoginScreen.js,StudentSignupScreen.js,StudentDashboardScreen.js,NoticeDetailScreen.js,NotificationsScreen.js,ReactionPopup.js}

# Lecturer screens
touch src/screens/lecturer/{LecturerLoginScreen.js,LecturerSignupScreen.js,LecturerDashboardScreen.js,CreateNoticeScreen.js,NoticePreviewScreen.js,MyNoticesScreen.js}

# HOD screens
touch src/screens/hod/{HODLoginScreen.js,HODSignupScreen.js,HODDashboardScreen.js,PendingApprovalsScreen.js,NoticeApprovalScreen.js,ApprovedNoticesScreen.js,RejectedNoticesScreen.js,HODCreateNoticeScreen.js,HODNoticePreviewScreen.js}

# Other folders
touch src/components/.gitkeep
touch src/navigation/.gitkeep
touch src/assets/.gitkeep
touch src/constants/.gitkeep
touch src/utils/.gitkeep
touch src/services/.gitkeep
