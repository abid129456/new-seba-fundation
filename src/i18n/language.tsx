"use client";

import {createContext,useContext,useEffect,useMemo,useState} from "react";
import {readLanguagePreference,writeLanguagePreference} from "@/i18n/preference";

export type Language="en"|"bn";
const copy:Record<Language,Record<string,string>> = {
    en: {
        language: "Language",
        story: "Our story",
        programs: "Programs",
        events: "Events",
        gallery: "Gallery",
        volunteer: "Volunteer",
        notices: "Notices",
        contact: "Contact",
        signIn: "Sign in",
        makeDifference: "Make a difference",
        footerCare: "Small acts of care can change everything.",
        giveCare: "Give with care",
        languageEnglish: "English",
        languageBangla: "বাংলা",
        aboutEyebrow: "Who we are",
        aboutTitle: "A little care can change everything.",
        programsEyebrow: "Where care takes shape",
        programsTitle: "Good things are growing.",
        programsDescription: "Explore community-led work creating lasting opportunity and care.",
        eventsEyebrow: "Come together",
        eventsTitle: "Time spent together matters.",
        eventsDescription: "Join a gathering, learn alongside neighbors, and help create a kinder community.",
        noticesEyebrow: "Updates from Seba",
        noticesTitle: "Notices and announcements.",
        noticesDescription: "Recent news and important information from our team.",
        contactEyebrow: "Say hello",
        contactTitle: "We would love to hear from you.",
        contactDescription: "Send a note to our team. We keep it safe and reply by email when we can.",
        volunteerEyebrow: "Be part of it",
        volunteerTitle: "There is room for you here.",
        volunteerDescription: "Share your skills, time and ideas. Our team will review your application and get in touch.",
        galleryEyebrow: "Stories in pictures",
        galleryTitle: "Our Gallery",
        galleryDescription: "Moments of care and community from Seba Foundation.",
        galleryUnavailable: "Gallery is temporarily unavailable",
        tryAgain: "Please try again later.",
        galleryEmptyTitle: "Gallery coming soon",
        galleryEmpty: "There are no published images to show yet.",
        homeAnnouncement: "A little care can change everything",
        homeAnnouncementLink: "See what we’re doing",
        homeEyebrow: "A kinder world starts here",
        homeTitle: "When we care for each other, we all rise.",
        homeDescription: "We partner with communities across Bangladesh to make opportunity, dignity, and hope part of everyday life.",
        discoverWork: "Discover our work",
        homeStory: "Our story",
        homeRooted: "Rooted in community.",
        homeGrowing: "Growing together, every day.",
        whoWeAre: "WHO WE ARE",
        homeIntro: "Not here to save the day. Here to build a better one.",
        homeIntroBody: "Seba means service. To us, it means showing up, listening closely, and making sure every person has the chance to shape their own future.",
        getToKnowUs: "Get to know us",
        homeGoodAdding: "A little good, adding up",
        homeProgress: "Real progress is made together. Here’s our start.",
        yearsService: "YEARS OF SERVICE",
        livesReached: "LIVES REACHED",
        communitiesServed: "COMMUNITIES SERVED",
        locallyLed: "LOCALLY LED PROGRAMS",
        impactNote: "IMPACT FIGURES WILL BE SHARED AS OUR PROGRAMS BEGIN.",
        whereCare: "Where care takes shape",
        allOurWork: "All our work",
        programImageNote: "*Program imagery is illustrative while our stories and field photography are being prepared.",
        quote: "Care isn’t something we give. It’s something we grow together.",
        roomHere: "There’s room for you here",
        homeCtaTitle: "The world gets softer when we show up.",
        homeCtaBody: "One small act of care can travel further than you think. Come be part of what’s next.",
        makeDifferenceCta: "Let’s make a difference",
        explore: "EXPLORE",
        bePart: "BE PART OF IT",
        ourWork: "Our work",
        ourImpact: "Our impact",
        giveHeart: "Give with heart",
        sayHello: "Say hello",
        builtTogether: "BUILT ON THE BELIEF THAT WE’RE BETTER TOGETHER",
        paymentMethod: "Payment method",
        manualTransfer: "Manual transfer",
        sslSandbox: "Online payment via SSLCommerz",
        fullName: "Full name",
        email: "Email",
        phone: "Phone",
        phoneRequired: "(required for checkout)",
        phoneOptional: "(optional)",
        amountBdt: "Amount (BDT)",
        programOptional: "Program (optional)",
        generalDonation: "General donation",
        transactionReference: "Transaction reference (optional)",
        keepPrivate: "Keep my name private on public donor lists",
        sandboxNotice: "Your donation status changes only after server-side gateway validation.",
        manualNotice: "This records a pending manual donation. No payment is processed here.",
        continuePayment: "Continue to secure payment",
        recordDonation: "Record my donation",
        startingCheckout: "Starting secure checkout…",
        sending: "Sending…",
        applicationReceived: "We received your Seba Foundation volunteer application",
        donationReceipt: "Your Seba Foundation donation receipt",
        submitApplication: "Submit application",
        sendMessage: "Send message",
        availability: "Availability",
        address: "Address",
        skills: "Skills, separated by commas",
        interests: "Areas of interest",
        motivation: "Why would you like to volunteer?",
        subject: "Subject",
        message: "Message",
        yourName: "Your name",
        send: "Send message",
        languageSelected: "Selected language"
    },
    bn: {
        language: "ভাষা",
        story: "আমাদের গল্প",
        programs: "কার্যক্রম",
        events: "ইভেন্ট",
        gallery: "ছবির গ্যালারি",
        volunteer: "স্বেচ্ছাসেবক",
        notices: "ঘোষণা",
        contact: "যোগাযোগ",
        signIn: "সাইন ইন",
        makeDifference: "পরিবর্তনে অংশ নিন",
        footerCare: "ছোট ছোট যত্নই বদলে দিতে পারে সবকিছু।",
        giveCare: "ভালোবাসা দিয়ে সহায়তা করুন",
        languageEnglish: "English",
        languageBangla: "বাংলা",
        aboutEyebrow: "আমরা কারা",
        aboutTitle: "একটু যত্ন বদলে দিতে পারে সবকিছু।",
        programsEyebrow: "যেখানে যত্ন কাজে রূপ নেয়",
        programsTitle: "ভালো কাজ এগিয়ে চলেছে।",
        programsDescription: "কমিউনিটির নেতৃত্বে তৈরি সুযোগ ও যত্নের উদ্যোগগুলো দেখুন।",
        eventsEyebrow: "একসঙ্গে হই",
        eventsTitle: "একসঙ্গে কাটানো সময় গুরুত্বপূর্ণ।",
        eventsDescription: "আমাদের আয়োজনে যোগ দিন, প্রতিবেশীদের সঙ্গে শিখুন, আরও যত্নশীল কমিউনিটি গড়ুন।",
        noticesEyebrow: "সেবার খবর",
        noticesTitle: "ঘোষণা ও গুরুত্বপূর্ণ তথ্য।",
        noticesDescription: "আমাদের দলের সাম্প্রতিক খবর ও প্রয়োজনীয় তথ্য।",
        contactEyebrow: "যোগাযোগ করুন",
        contactTitle: "আপনার কথা শুনতে আমরা আগ্রহী।",
        contactDescription: "আমাদের একটি বার্তা পাঠান। আমরা যত্নের সঙ্গে রাখব এবং সম্ভব হলে ইমেইলে উত্তর দেব।",
        volunteerEyebrow: "আমাদের সঙ্গে থাকুন",
        volunteerTitle: "আপনার জন্যও এখানে জায়গা আছে।",
        volunteerDescription: "আপনার দক্ষতা, সময় ও ভাবনা ভাগ করুন। আমাদের দল আবেদনটি দেখে আপনার সঙ্গে যোগাযোগ করবে।",
        galleryEyebrow: "ছবিতে আমাদের গল্প",
        galleryTitle: "ছবির গ্যালারি",
        galleryDescription: "সেবা ফাউন্ডেশনের যত্ন ও কমিউনিটির কিছু মুহূর্ত।",
        galleryUnavailable: "গ্যালারি সাময়িকভাবে দেখা যাচ্ছে না",
        tryAgain: "অনুগ্রহ করে পরে আবার চেষ্টা করুন।",
        galleryEmptyTitle: "গ্যালারি শিগগিরই আসছে",
        galleryEmpty: "এখনো প্রকাশিত কোনো ছবি নেই।",
        homeAnnouncement: "একটু যত্ন বদলে দিতে পারে সবকিছু",
        homeAnnouncementLink: "আমরা কী করছি দেখুন",
        homeEyebrow: "আরও মানবিক পৃথিবীর শুরু এখানেই",
        homeTitle: "একে অন্যের পাশে দাঁড়ালে, আমরা সবাই এগিয়ে যাই।",
        homeDescription: "বাংলাদেশের বিভিন্ন কমিউনিটির সঙ্গে কাজ করে আমরা সুযোগ, মর্যাদা ও আশাকে প্রতিদিনের জীবনের অংশ করতে চাই।",
        discoverWork: "আমাদের কাজ দেখুন",
        homeStory: "আমাদের গল্প",
        homeRooted: "কমিউনিটির শিকড়ে।",
        homeGrowing: "প্রতিদিন একসঙ্গে এগিয়ে চলি।",
        whoWeAre: "আমরা কারা",
        homeIntro: "একদিনের নায়ক হতে নয়। আরও ভালো আগামী গড়তে।",
        homeIntroBody: "সেবা মানে পাশে থাকা, মন দিয়ে শোনা এবং প্রত্যেকের নিজের ভবিষ্যৎ গড়ার সুযোগ নিশ্চিত করা।",
        getToKnowUs: "আমাদের সম্পর্কে জানুন",
        homeGoodAdding: "ছোট ছোট ভালো কাজের যোগফল",
        homeProgress: "বাস্তব অগ্রগতি আসে একসঙ্গে কাজ করলে। এটাই আমাদের শুরু।",
        yearsService: "সেবার বছর",
        livesReached: "উপকৃত মানুষ",
        communitiesServed: "সেবাপ্রাপ্ত কমিউনিটি",
        locallyLed: "স্থানীয় নেতৃত্বের উদ্যোগ",
        impactNote: "আমাদের কার্যক্রম শুরু হলে প্রভাবের তথ্য জানানো হবে।",
        whereCare: "যেখানে যত্ন কাজে রূপ নেয়",
        allOurWork: "আমাদের সব কাজ",
        programImageNote: "*আমাদের নিজস্ব ছবি প্রস্তুত না হওয়া পর্যন্ত কার্যক্রমের ছবিগুলো উদাহরণ হিসেবে ব্যবহৃত।",
        quote: "যত্ন শুধু কাউকে দেওয়া হয় না। যত্ন একসঙ্গে গড়ে তোলা হয়।",
        roomHere: "আপনার জন্যও এখানে জায়গা আছে",
        homeCtaTitle: "আমরা পাশে দাঁড়ালে পৃথিবী আরও কোমল হয়।",
        homeCtaBody: "যত্নের ছোট্ট কাজও অনেক দূর পৌঁছাতে পারে। আমাদের পরের উদ্যোগে যোগ দিন।",
        makeDifferenceCta: "পরিবর্তনে অংশ নিন",
        explore: "ঘুরে দেখুন",
        bePart: "অংশ নিন",
        ourWork: "আমাদের কাজ",
        ourImpact: "আমাদের প্রভাব",
        giveHeart: "ভালোবাসা দিয়ে সহায়তা",
        sayHello: "যোগাযোগ করুন",
        builtTogether: "আমরা একসঙ্গে আরও ভালো—এই বিশ্বাসে তৈরি",
        paymentMethod: "পেমেন্টের পদ্ধতি",
        manualTransfer: "ম্যানুয়াল ট্রান্সফার",
        sslSandbox: "SSLCommerz-এর মাধ্যমে অনলাইন পেমেন্ট",
        fullName: "পুরো নাম",
        email: "ইমেইল",
        phone: "ফোন",
        phoneRequired: "(পেমেন্টের জন্য প্রয়োজন)",
        phoneOptional: "(ঐচ্ছিক)",
        amountBdt: "পরিমাণ (BDT)",
        programOptional: "কার্যক্রম (ঐচ্ছিক)",
        generalDonation: "সাধারণ অনুদান",
        transactionReference: "লেনদেনের রেফারেন্স (ঐচ্ছিক)",
        keepPrivate: "প্রকাশিত দাতার তালিকায় আমার নাম গোপন রাখুন",
        sandboxNotice: "সার্ভারে গেটওয়ে যাচাইয়ের পরেই অনুদানের অবস্থা বদলাবে।",
        manualNotice: "এটি একটি অপেক্ষমাণ ম্যানুয়াল অনুদান হিসেবে জমা হবে। এখানে পেমেন্ট নেওয়া হয় না।",
        continuePayment: "নিরাপদ পেমেন্টে এগিয়ে যান",
        recordDonation: "অনুদান জমা দিন",
        startingCheckout: "নিরাপদ পেমেন্ট শুরু হচ্ছে…",
        sending: "পাঠানো হচ্ছে…",
        applicationReceived: "সেবা ফাউন্ডেশনে স্বেচ্ছাসেবার আবেদন পেয়েছি",
        donationReceipt: "সেবা ফাউন্ডেশনের অনুদানের রসিদ",
        submitApplication: "আবেদন জমা দিন",
        sendMessage: "বার্তা পাঠান",
        availability: "সময় দেওয়ার সুযোগ",
        address: "ঠিকানা",
        skills: "দক্ষতা, কমা দিয়ে আলাদা করুন",
        interests: "আগ্রহের ক্ষেত্র",
        motivation: "কেন স্বেচ্ছাসেবক হতে চান?",
        subject: "বিষয়",
        message: "বার্তা",
        yourName: "আপনার নাম",
        send: "বার্তা পাঠান",
        languageSelected: "নির্বাচিত ভাষা"
    }
};
Object.assign(copy.en, {
    aboutDescription: "Seba means service. Seba Foundation is being built around community-led care, dignity, and opportunity across Bangladesh.",
    donateEyebrow: "Give with heart",
    donateTitle: "Your care can travel further.",
    donateDescription: "Support community work with a manual contribution or secure sandbox checkout.",
    backHome: "Back to home",
    home: "Home",
    carePlace: "A place for people who care",
    careTitle: "Care grows when we show up.",
    careDescription: "Sign in to stay connected with the work and the community behind it.",
    joinCommunity: "Join the community",
    welcomeBack: "Welcome back",
    makeRoom: "Make room for good.",
    goodToSee: "Good to see you.",
    registerSubtitle: "Create your Seba account and stay close to what matters.",
    loginSubtitle: "Sign in to your Seba Foundation account.",
    password: "Password",
    forgotPassword: "Forgot your password?",
    pleaseWait: "Please wait…",
    createAccount: "Create my account",
    newToSeba: "New to Seba?",
    alreadySeba: "Already part of Seba?",
    createAccountLink: "Create an account",
    privateNotice: "Your account details are kept private and used to support your Seba Foundation account.",
    yourPassword: "Your password",
    passwordLength: "At least 12 characters",
    passwordHint: "Use 12 or more characters.",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    adminNavigation: "Admin navigation",
    dashboard: "Dashboard",
    donations: "Donations",
    users: "Users",
    settings: "Settings",
    contactMessages: "Contact messages",
    galleryMedia: "Gallery / Media",
    reports: "Reports",
    logout: "Logout",
    backWebsite: "Back to website",
    foundationAdministration: "Foundation administration",
    homeFooter: "A little care, a lot of possibility. Building it together, across Bangladesh."
});
Object.assign(copy.bn, {
    aboutDescription: "সেবার মানে সেবা করা। বাংলাদেশজুড়ে কমিউনিটির নেতৃত্বে যত্ন, মর্যাদা ও সুযোগ গড়ে তুলছে সেবা ফাউন্ডেশন।",
    donateEyebrow: "ভালোবাসা দিয়ে সহায়তা",
    donateTitle: "আপনার সহায়তা আরও দূর পৌঁছাক।",
    donateDescription: "ম্যানুয়াল অনুদান দিন অথবা নিরাপদ স্যান্ডবক্স পেমেন্ট ব্যবহার করুন।",
    backHome: "হোমে ফিরুন",
    home: "হোম",
    carePlace: "যত্নশীল মানুষদের ঠিকানা",
    careTitle: "আমরা পাশে দাঁড়ালে যত্ন বাড়ে।",
    careDescription: "আমাদের কাজ ও কমিউনিটির সঙ্গে যুক্ত থাকতে সাইন ইন করুন।",
    joinCommunity: "কমিউনিটিতে যোগ দিন",
    welcomeBack: "আবার স্বাগতম",
    makeRoom: "ভালো কিছুর জন্য জায়গা করুন।",
    goodToSee: "আপনাকে দেখে ভালো লাগছে।",
    registerSubtitle: "সেবা অ্যাকাউন্ট খুলে গুরুত্বপূর্ণ কাজের সঙ্গে যুক্ত থাকুন।",
    loginSubtitle: "আপনার সেবা ফাউন্ডেশন অ্যাকাউন্টে সাইন ইন করুন।",
    password: "পাসওয়ার্ড",
    forgotPassword: "পাসওয়ার্ড ভুলে গেছেন?",
    pleaseWait: "একটু অপেক্ষা করুন…",
    createAccount: "অ্যাকাউন্ট তৈরি করুন",
    newToSeba: "সেবায় নতুন?",
    alreadySeba: "আগেই সেবার সঙ্গে আছেন?",
    createAccountLink: "অ্যাকাউন্ট খুলুন",
    privateNotice: "আপনার অ্যাকাউন্টের তথ্য গোপন রাখা হয় এবং সেবা অ্যাকাউন্ট পরিচালনায় ব্যবহৃত হয়।",
    yourPassword: "আপনার পাসওয়ার্ড",
    passwordLength: "কমপক্ষে ১২টি অক্ষর",
    passwordHint: "১২ বা তার বেশি অক্ষর ব্যবহার করুন।",
    openMenu: "মেনু খুলুন",
    closeMenu: "মেনু বন্ধ করুন",
    adminNavigation: "অ্যাডমিন নেভিগেশন",
    dashboard: "ড্যাশবোর্ড",
    donations: "অনুদান",
    users: "ব্যবহারকারী",
    settings: "সেটিংস",
    contactMessages: "যোগাযোগের বার্তা",
    galleryMedia: "গ্যালারি / মিডিয়া",
    reports: "রিপোর্ট",
    logout: "লগ আউট",
    backWebsite: "ওয়েবসাইটে ফিরুন",
    foundationAdministration: "ফাউন্ডেশন প্রশাসন",
    homeFooter: "একটু যত্ন, অনেক সম্ভাবনা। বাংলাদেশজুড়ে একসঙ্গে গড়ে তুলি।"
});


Object.assign(copy.en,{languagePreference:"Language",profileTitle:"Your Seba space",profileDescription:"Manage your account details and stay close to the work.",personalDetails:"Personal details",emailAddress:"Email address",saveChanges:"Save changes",saving:"Saving…",profileUpdated:"Your profile has been updated.",saveProfileError:"Could not save your profile.",membership:"Your membership",membershipDescription:"Your Seba account gives you a place to stay connected as the community grows.",accountType:"Account type",accountStatus:"Account status",memberSince:"Member since",manageUsers:"Manage users",changePassword:"Change password",currentPassword:"Current password",newPassword:"New password",confirmPassword:"Confirm new password",passwordLengthHint:"Use at least 12 characters.",passwordMismatch:"The new passwords do not match.",passwordUpdated:"Password updated. Other active sessions have been signed out.",passwordError:"Could not update your password.",updatePassword:"Update password",updating:"Updating…",signOut:"Sign out",backHome:"Back to home",donationHistory:"Donation history",volunteerApplications:"Volunteer applications",yourAccount:"Your Seba account",adminDashboard:"Dashboard",adminDonations:"Donations",adminPrograms:"Programs",adminEvents:"Events",adminVolunteers:"Volunteers",adminUsers:"Users",adminNotices:"Notices",adminMessages:"Contact messages",adminGallery:"Gallery / Media",adminReports:"Reports",adminSettings:"Settings",adminNavigationLabel:"Admin navigation",backToWebsite:"Back to website",collapseSidebar:"Collapse sidebar",expandSidebar:"Expand sidebar",searchByName:"Search by name or email",allRoles:"All roles",person:"Person",joined:"Joined",role:"Role",details:"Details",view:"View",noResults:"No results found",close:"Close",save:"Save",cancel:"Cancel",edit:"Edit",delete:"Delete",reply:"Reply",sendReply:"Send reply",apply:"Apply",dateFrom:"From",dateTo:"To",applyRange:"Apply range",exportCsv:"Export CSV",verified:"Verified",failed:"Failed",refunded:"Refunded",published:"Published",draft:"Draft",approved:"Approved",rejected:"Rejected",active:"Active",inactive:"Inactive",newStatus:"New",inProgress:"In progress",replied:"Replied",closed:"Closed",donor:"Donor",amount:"Amount",transactionReference:"Transaction reference",created:"Created",updated:"Updated",detailsTitle:"Details",saveSettings:"Save settings",uploadImage:"Upload image",deleteImage:"Delete image",searchDonations:"Search donor, email, reference",applicationStatus:"Application status",adminNote:"Admin note",loadingFailed:"Could not load this information.",retry:"Please retry later.",saveSuccess:"Changes saved.",website:"Website",foundationName:"Foundation name",shortDescription:"Short description",mission:"Mission",socialLinks:"Social links"});
Object.assign(copy.bn,{languagePreference:"ভাষা",profileTitle:"আপনার সেবা অ্যাকাউন্ট",profileDescription:"অ্যাকাউন্টের তথ্য পরিচালনা করুন এবং আমাদের কাজের সঙ্গে যুক্ত থাকুন।",personalDetails:"ব্যক্তিগত তথ্য",emailAddress:"ইমেইল ঠিকানা",saveChanges:"পরিবর্তন সংরক্ষণ করুন",saving:"সংরক্ষণ হচ্ছে…",profileUpdated:"আপনার প্রোফাইল হালনাগাদ হয়েছে।",saveProfileError:"প্রোফাইল সংরক্ষণ করা যায়নি।",membership:"আপনার সদস্যতা",membershipDescription:"কমিউনিটি এগিয়ে যাওয়ার সঙ্গে সেবা অ্যাকাউন্ট আপনাকে যুক্ত থাকতে সাহায্য করে।",accountType:"অ্যাকাউন্টের ধরন",accountStatus:"অ্যাকাউন্টের অবস্থা",memberSince:"সদস্য হয়েছেন",manageUsers:"ব্যবহারকারী পরিচালনা",changePassword:"পাসওয়ার্ড পরিবর্তন",currentPassword:"বর্তমান পাসওয়ার্ড",newPassword:"নতুন পাসওয়ার্ড",confirmPassword:"নতুন পাসওয়ার্ড নিশ্চিত করুন",passwordLengthHint:"কমপক্ষে ১২টি অক্ষর ব্যবহার করুন।",passwordMismatch:"নতুন পাসওয়ার্ড দুটি মেলেনি।",passwordUpdated:"পাসওয়ার্ড হালনাগাদ হয়েছে। অন্য সক্রিয় সেশনগুলো থেকে সাইন আউট করা হয়েছে।",passwordError:"পাসওয়ার্ড হালনাগাদ করা যায়নি।",updatePassword:"পাসওয়ার্ড হালনাগাদ",updating:"হালনাগাদ হচ্ছে…",signOut:"সাইন আউট",backHome:"হোমে ফিরুন",donationHistory:"অনুদানের ইতিহাস",volunteerApplications:"স্বেচ্ছাসেবার আবেদন",yourAccount:"আপনার সেবা অ্যাকাউন্ট",adminDashboard:"ড্যাশবোর্ড",adminDonations:"অনুদান",adminPrograms:"কার্যক্রম",adminEvents:"ইভেন্ট",adminVolunteers:"স্বেচ্ছাসেবক",adminUsers:"ব্যবহারকারী",adminNotices:"ঘোষণা",adminMessages:"যোগাযোগের বার্তা",adminGallery:"গ্যালারি / মিডিয়া",adminReports:"রিপোর্ট",adminSettings:"সেটিংস",adminNavigationLabel:"অ্যাডমিন নেভিগেশন",backToWebsite:"ওয়েবসাইটে ফিরুন",collapseSidebar:"সাইডবার ছোট করুন",expandSidebar:"সাইডবার বড় করুন",searchByName:"নাম বা ইমেইল দিয়ে খুঁজুন",allRoles:"সব ভূমিকা",person:"ব্যক্তি",joined:"যোগ দিয়েছেন",role:"ভূমিকা",details:"বিস্তারিত",view:"দেখুন",noResults:"কোনো ফল পাওয়া যায়নি",close:"বন্ধ করুন",save:"সংরক্ষণ",cancel:"বাতিল",edit:"সম্পাদনা",delete:"মুছুন",reply:"উত্তর",sendReply:"উত্তর পাঠান",apply:"প্রয়োগ করুন",dateFrom:"শুরু",dateTo:"শেষ",applyRange:"সময়সীমা প্রয়োগ",exportCsv:"CSV ডাউনলোড",verified:"যাচাইকৃত",failed:"ব্যর্থ",refunded:"ফেরত দেওয়া",published:"প্রকাশিত",draft:"খসড়া",approved:"অনুমোদিত",rejected:"প্রত্যাখ্যাত",active:"সক্রিয়",inactive:"নিষ্ক্রিয়",newStatus:"নতুন",inProgress:"চলমান",replied:"উত্তর দেওয়া হয়েছে",closed:"বন্ধ",donor:"দাতা",amount:"পরিমাণ",transactionReference:"লেনদেনের রেফারেন্স",created:"তৈরি হয়েছে",updated:"হালনাগাদ",detailsTitle:"বিস্তারিত",saveSettings:"সেটিংস সংরক্ষণ",uploadImage:"ছবি আপলোড",deleteImage:"ছবি মুছুন",searchDonations:"দাতা, ইমেইল বা রেফারেন্স খুঁজুন",applicationStatus:"আবেদনের অবস্থা",adminNote:"অ্যাডমিন নোট",loadingFailed:"তথ্য লোড করা যায়নি।",retry:"আবার চেষ্টা করুন।",saveSuccess:"পরিবর্তন সংরক্ষিত হয়েছে।",website:"ওয়েবসাইট",foundationName:"ফাউন্ডেশনের নাম",shortDescription:"সংক্ষিপ্ত বিবরণ",mission:"লক্ষ্য",socialLinks:"সামাজিক যোগাযোগ"});

Object.assign(copy.en,{operations:"Operations",searchDonationsDescription:"Search and review donation records.",verify:"Verify",reject:"Reject",donationRecord:"Donation record",verificationPending:"Verification pending",manualReview:"Manual review",anonymousDonor:"Anonymous donor",private:"Private",records:"records",noDonationsFound:"No donations found",searchFilterHint:"Try a different search or status filter."});
Object.assign(copy.bn,{operations:"কার্যক্রম",searchDonationsDescription:"অনুদানের তথ্য খুঁজুন ও পর্যালোচনা করুন।",verify:"যাচাই করুন",reject:"প্রত্যাখ্যান",donationRecord:"অনুদানের তথ্য",verificationPending:"যাচাই অপেক্ষমাণ",manualReview:"ম্যানুয়াল পর্যালোচনা",anonymousDonor:"নাম প্রকাশে অনিচ্ছুক দাতা",private:"গোপন",records:"টি রেকর্ড",noDonationsFound:"কোনো অনুদান পাওয়া যায়নি",searchFilterHint:"অন্য শব্দ বা অবস্থা দিয়ে খুঁজুন।"});

Object.assign(copy.en,{contentStudio:"Content studio",createNew:"Create new",title:"Title",date:"Date",location:"Location",targetAmount:"Target amount",raisedAmount:"Raised amount",actions:"Actions",slug:"Slug",category:"Category",featured:"Featured",linkedProgram:"Linked program",createNotice:"Create notice",administration:"Administration",applicant:"Applicant",sender:"Sender",readStatus:"Read status",publication:"Publication",expires:"Expires",reviewDetails:"Details / review",open:"Open",unread:"Unread",read:"Read",markRead:"Mark read",markUnread:"Mark unread",previousReply:"Previous reply",replyByEmail:"Reply by email",skillsLabel:"Skills",interestsLabel:"Interests",availability:"Availability",motivation:"Motivation",publish:"Publish",unpublish:"Unpublish"});
Object.assign(copy.bn,{contentStudio:"কনটেন্ট ব্যবস্থাপনা",createNew:"নতুন তৈরি করুন",title:"শিরোনাম",date:"তারিখ",location:"স্থান",targetAmount:"লক্ষ্যমাত্রা",raisedAmount:"সংগৃহীত অর্থ",actions:"করণীয়",slug:"স্লাগ",category:"বিভাগ",featured:"বিশেষভাবে দেখান",linkedProgram:"সংযুক্ত কার্যক্রম",createNotice:"ঘোষণা তৈরি করুন",administration:"প্রশাসন",applicant:"আবেদনকারী",sender:"প্রেরক",readStatus:"পাঠের অবস্থা",publication:"প্রকাশনা",expires:"মেয়াদ শেষ",reviewDetails:"বিস্তারিত / পর্যালোচনা",open:"খুলুন",unread:"অপঠিত",read:"পঠিত",markRead:"পঠিত হিসেবে চিহ্নিত",markUnread:"অপঠিত হিসেবে চিহ্নিত",previousReply:"আগের উত্তর",replyByEmail:"ইমেইলে উত্তর",skillsLabel:"দক্ষতা",interestsLabel:"আগ্রহ",availability:"সময় দেওয়ার সুযোগ",motivation:"আবেদনের কারণ",publish:"প্রকাশ করুন",unpublish:"প্রকাশনা প্রত্যাহার"});

Object.assign(copy.en,{imageFile:"Image file",caption:"Caption",alternativeText:"Alternative text",supportedImageFormats:"JPEG, PNG, WebP, or GIF · maximum 5 MB",uploading:"Uploading…",noImages:"No uploaded images",uploadImageStart:"Upload an image to begin your gallery.",foundationLogoPreview:"Foundation logo preview",foundationProfile:"Foundation profile",contactEmail:"Contact email",aboutMission:"About / mission",logoUrl:"Logo URL",uploadLogo:"Upload logo"});
Object.assign(copy.bn,{imageFile:"ছবির ফাইল",caption:"ক্যাপশন",alternativeText:"বিকল্প বর্ণনা",supportedImageFormats:"JPEG, PNG, WebP বা GIF · সর্বোচ্চ ৫ MB",uploading:"আপলোড হচ্ছে…",noImages:"কোনো ছবি আপলোড হয়নি",uploadImageStart:"গ্যালারি শুরু করতে একটি ছবি আপলোড করুন।",foundationLogoPreview:"ফাউন্ডেশনের লোগো",foundationProfile:"ফাউন্ডেশনের পরিচিতি",contactEmail:"যোগাযোগের ইমেইল",aboutMission:"পরিচিতি / লক্ষ্য",logoUrl:"লোগোর URL",uploadLogo:"লোগো আপলোড"});

Object.assign(copy.en,{role_user:"User",role_volunteer:"Volunteer",role_moderator:"Moderator",role_admin:"Admin",role_super_admin:"Super admin",status_active:"Active",status_inactive:"Inactive",status_suspended:"Suspended",peopleAccess:"People & access",userManagementDescription:"Search accounts and manage roles and status.",filterByRole:"Filter by role",filterByStatus:"Filter by status",you:"YOU",accounts:"accounts",page:"Page",userSecurityNote:"Your server-side role controls which accounts you can manage. Password hashes and reset tokens are never included in these results.",lastSignIn:"Last sign in",notYet:"Not yet",accountDetails:"Account details",updateProfile:"Update profile",saveProfile:"Save profile"});
Object.assign(copy.bn,{role_user:"ব্যবহারকারী",role_volunteer:"স্বেচ্ছাসেবক",role_moderator:"পর্যালোচক",role_admin:"অ্যাডমিন",role_super_admin:"সুপার অ্যাডমিন",status_active:"সক্রিয়",status_inactive:"নিষ্ক্রিয়",status_suspended:"স্থগিত",peopleAccess:"ব্যবহারকারী ও প্রবেশাধিকার",userManagementDescription:"অ্যাকাউন্ট খুঁজুন এবং ভূমিকা ও অবস্থা পরিচালনা করুন।",filterByRole:"ভূমিকা দিয়ে ফিল্টার",filterByStatus:"অবস্থা দিয়ে ফিল্টার",you:"আপনি",accounts:"টি অ্যাকাউন্ট",page:"পৃষ্ঠা",userSecurityNote:"সার্ভারে নির্ধারিত ভূমিকা অনুযায়ী অ্যাকাউন্ট পরিচালনা করা যায়। পাসওয়ার্ড হ্যাশ ও রিসেট টোকেন ফলাফলে অন্তর্ভুক্ত হয় না।",lastSignIn:"সর্বশেষ সাইন ইন",notYet:"এখনো নয়",accountDetails:"অ্যাকাউন্টের বিস্তারিত",updateProfile:"প্রোফাইল হালনাগাদ",saveProfile:"প্রোফাইল সংরক্ষণ"});

Object.assign(copy.en,{targetAmountLabel:"Target amount",raisedAmountLabel:"Raised amount",createProgram:"Create program",createEvent:"Create event",publicationStatus:"Publication status",referenceProgram:"Reference / Program",recordsExported:"donation records exported.",verifyDonationPrompt:"Verify this donation?",rejectDonationPrompt:"Reject this donation?",enterTransactionReference:"Enter the payment transaction reference:",donationVerifiedSuccess:"Donation verified successfully.",donationRejected:"Donation rejected.",unableUpdateDonation:"Unable to update donation",donationPagination:"Donation pagination",anonymousDonor:"Anonymous donor",generalDonation:"General donation",manualReview:"Manual review",closeNotification:"Dismiss notification"});
Object.assign(copy.bn,{targetAmountLabel:"লক্ষ্যমাত্রা",raisedAmountLabel:"সংগৃহীত অর্থ",createProgram:"কার্যক্রম তৈরি",createEvent:"ইভেন্ট তৈরি",publicationStatus:"প্রকাশনার অবস্থা",referenceProgram:"রেফারেন্স / কার্যক্রম",recordsExported:"টি অনুদানের রেকর্ড রপ্তানি হয়েছে।",verifyDonationPrompt:"এই অনুদান যাচাই করবেন?",rejectDonationPrompt:"এই অনুদান প্রত্যাখ্যান করবেন?",enterTransactionReference:"পেমেন্টের লেনদেন রেফারেন্স লিখুন:",donationVerifiedSuccess:"অনুদান সফলভাবে যাচাই হয়েছে।",donationRejected:"অনুদান প্রত্যাখ্যান করা হয়েছে।",unableUpdateDonation:"অনুদান হালনাগাদ করা যায়নি",donationPagination:"অনুদানের পৃষ্ঠা",anonymousDonor:"নাম প্রকাশে অনিচ্ছুক দাতা",generalDonation:"সাধারণ অনুদান",manualReview:"ম্যানুয়াল পর্যালোচনা",closeNotification:"বার্তা বন্ধ করুন"});
Object.assign(copy.bn,{"Could not load user accounts.":"ব্যবহারকারীর অ্যাকাউন্ট লোড করা যায়নি।","Could not load user details.":"ব্যবহারকারীর তথ্য লোড করা যায়নি।","Could not update this account status.":"অ্যাকাউন্টের অবস্থা হালনাগাদ করা যায়নি।","Could not update this profile.":"প্রোফাইল হালনাগাদ করা যায়নি।","Could not update this role.":"ভূমিকা হালনাগাদ করা যায়নি।"});

Object.assign(copy.en,{foundationAnalytics:"Foundation analytics",reportsDescription:"Real donation and operations summaries for the selected period.",reportsError:"Reports could not be loaded. Please retry later.",noActivity:"No activity in this date range",widenRange:"Try a wider date range. Report data comes from database records.",verifiedDonationTrend:"Verified donation trend",verifiedRevenueByMonth:"Revenue by month · verified donations only",noVerifiedDonations:"No verified donations in this period.",statusSummary:"Status summary",programWiseDonations:"Program-wise donations",noProgramDonations:"No donations linked to programs in this period.",verifiedAmount:"Verified amount",programsEvents:"Programs and events",publishedPrograms:"Published programs",draftPrograms:"Draft programs",programGoalTotal:"Program goal total",raisedTotal:"Raised total (model)",publishedEvents:"Published events",draftEvents:"Draft events",upcomingEvents:"Upcoming events",registeredUsers:"Registered users",unreadMessages:"Unread messages",donationsTotal:"Donations",verifiedRevenue:"Verified revenue"});
Object.assign(copy.bn,{foundationAnalytics:"ফাউন্ডেশনের পরিসংখ্যান",reportsDescription:"নির্বাচিত সময়ের অনুদান ও কার্যক্রমের সারসংক্ষেপ।",reportsError:"রিপোর্ট লোড করা যায়নি। পরে আবার চেষ্টা করুন।",noActivity:"এই সময়সীমায় কোনো কার্যক্রম নেই",widenRange:"বড় সময়সীমা বেছে নিন। রিপোর্টের তথ্য ডেটাবেস থেকে আসে।",verifiedDonationTrend:"যাচাইকৃত অনুদানের প্রবণতা",verifiedRevenueByMonth:"মাসভিত্তিক আয় · শুধু যাচাইকৃত অনুদান",noVerifiedDonations:"এই সময়সীমায় যাচাইকৃত অনুদান নেই।",statusSummary:"অবস্থার সারসংক্ষেপ",programWiseDonations:"কার্যক্রমভিত্তিক অনুদান",noProgramDonations:"এই সময়সীমায় কোনো কার্যক্রমের সঙ্গে অনুদান যুক্ত নেই।",verifiedAmount:"যাচাইকৃত অর্থ",programsEvents:"কার্যক্রম ও ইভেন্ট",publishedPrograms:"প্রকাশিত কার্যক্রম",draftPrograms:"খসড়া কার্যক্রম",programGoalTotal:"কার্যক্রমের মোট লক্ষ্যমাত্রা",raisedTotal:"মোট সংগৃহীত (মডেল)",publishedEvents:"প্রকাশিত ইভেন্ট",draftEvents:"খসড়া ইভেন্ট",upcomingEvents:"আসন্ন ইভেন্ট",registeredUsers:"নিবন্ধিত ব্যবহারকারী",unreadMessages:"অপঠিত বার্তা",donationsTotal:"অনুদান",verifiedRevenue:"যাচাইকৃত আয়"});

Object.assign(copy.en,{status_pending:"Pending",status_verified:"Verified",status_failed:"Failed",status_refunded:"Refunded",status_new:"New",status_in_progress:"In progress",status_replied:"Replied",status_closed:"Closed",status_approved:"Approved",status_rejected:"Rejected",status_published:"Published",status_draft:"Draft",status_active:"Active",status_inactive:"Inactive",status_suspended:"Suspended",createProgram:"Create program",createEvent:"Create event",uploadCoverImage:"Upload cover image (JPEG, PNG, WebP or GIF, max 5 MB)",record:"Record",choose:"Choose…",markFailed:"Mark failed",refund:"Refund",openReply:"Open reply",allMessages:"All messages",messageStatus:"Message status",shortDescription:"Short description",description:"Description",goalAmount:"Goal amount",coverImage:"Cover image URL",bannerImage:"Banner image URL",startDate:"Start date",endDate:"End date",programId:"Program ID (optional)",isFeatured:"Feature this program",isPublished:"Publish notice",content:"Content",expiresAt:"Expires at"});
Object.assign(copy.bn,{status_pending:"অপেক্ষমাণ",status_verified:"যাচাইকৃত",status_failed:"ব্যর্থ",status_refunded:"ফেরত দেওয়া",status_new:"নতুন",status_in_progress:"চলমান",status_replied:"উত্তর দেওয়া হয়েছে",status_closed:"বন্ধ",status_approved:"অনুমোদিত",status_rejected:"প্রত্যাখ্যাত",status_published:"প্রকাশিত",status_draft:"খসড়া",status_active:"সক্রিয়",status_inactive:"নিষ্ক্রিয়",status_suspended:"স্থগিত",createProgram:"কার্যক্রম তৈরি করুন",createEvent:"ইভেন্ট তৈরি করুন",uploadCoverImage:"কভার ছবি আপলোড করুন (JPEG, PNG, WebP বা GIF, সর্বোচ্চ ৫ MB)",record:"রেকর্ড",choose:"নির্বাচন করুন…",markFailed:"ব্যর্থ হিসেবে চিহ্নিত",refund:"ফেরত দিন",openReply:"উত্তর খুলুন",allMessages:"সব বার্তা",messageStatus:"বার্তার অবস্থা",shortDescription:"সংক্ষিপ্ত বিবরণ",description:"বিবরণ",goalAmount:"লক্ষ্যমাত্রা",coverImage:"কভার ছবির URL",bannerImage:"ব্যানারের ছবির URL",startDate:"শুরুর তারিখ",endDate:"শেষের তারিখ",programId:"কার্যক্রম ID (ঐচ্ছিক)",isFeatured:"কার্যক্রম বিশেষভাবে দেখান",isPublished:"ঘোষণা প্রকাশ করুন",content:"বিষয়বস্তু",expiresAt:"মেয়াদ শেষ"});

Object.assign(copy.en,{brandTagline:"SEBA FOUNDATION · PEOPLE FIRST, ALWAYS",profile:"Profile",errorEmptyName:"Name must be at least 2 characters.",errorInvalidEmail:"Enter a valid email address.",errorPasswordLength:"Password must contain at least 12 characters."});
Object.assign(copy.bn,{brandTagline:"সেবা ফাউন্ডেশন · মানুষ সবার আগে",profile:"প্রোফাইল",errorEmptyName:"নামে কমপক্ষে ২টি অক্ষর থাকতে হবে।",errorInvalidEmail:"সঠিক ইমেইল ঠিকানা লিখুন।",errorPasswordLength:"পাসওয়ার্ডে কমপক্ষে ১২টি অক্ষর থাকতে হবে।"});

Object.assign(copy.bn,{"Enter a valid email and password":"সঠিক ইমেইল ও পাসওয়ার্ড লিখুন","An account with this email already exists":"এই ইমেইল দিয়ে একটি অ্যাকাউন্ট আগে থেকেই আছে","Email or password is incorrect":"ইমেইল অথবা পাসওয়ার্ড সঠিক নয়","This account is inactive. Contact Seba Foundation for help.":"এই অ্যাকাউন্টটি নিষ্ক্রিয়। সহায়তার জন্য সেবা ফাউন্ডেশনে যোগাযোগ করুন।","This account is suspended. Contact Seba Foundation for help.":"এই অ্যাকাউন্টটি স্থগিত। সহায়তার জন্য সেবা ফাউন্ডেশনে যোগাযোগ করুন।","Your session is no longer valid":"আপনার সেশনের মেয়াদ শেষ হয়েছে","This account is inactive":"এই অ্যাকাউন্টটি নিষ্ক্রিয়","This account is suspended":"এই অ্যাকাউন্টটি স্থগিত","User not found":"ব্যবহারকারী পাওয়া যায়নি","Your current password is incorrect":"বর্তমান পাসওয়ার্ড সঠিক নয়","This password reset link is invalid or expired":"পাসওয়ার্ড রিসেট লিংকটি ভুল অথবা মেয়াদোত্তীর্ণ","At least one active super administrator must remain":"কমপক্ষে একজন সক্রিয় সুপার অ্যাডমিন থাকতে হবে","We could not sign you in. Please try again.":"সাইন ইন করা যায়নি। আবার চেষ্টা করুন।"});

Object.assign(copy.en,{noPublishedPrograms:"There are no published programs yet.",heroPhotoAlt:"A community member smiling warmly",heroPhotoCaption:"Hope looks good on everyone",scrollCue:"Scroll to feel something",impactAction:"Care in action",quoteCredit:"A thought we carry with us",sunlightAlt:"Sunlight over a green field",madeInBangladesh:"Made with care in Bangladesh."});
Object.assign(copy.bn,{noPublishedPrograms:"এখনো কোনো কার্যক্রম প্রকাশিত হয়নি।",heroPhotoAlt:"হাসিমুখে একজন কমিউনিটি সদস্য",heroPhotoCaption:"আশা সবার জন্য সুন্দর",scrollCue:"আরও জানতে নিচে দেখুন",impactAction:"যত্নের প্রয়াস",quoteCredit:"আমাদের সঙ্গে থাকা একটি ভাবনা",sunlightAlt:"সবুজ মাঠে সূর্যের আলো",madeInBangladesh:"বাংলাদেশে যত্ন দিয়ে তৈরি।"});

Object.assign(copy.en,{overview:"Overview",adminWelcomeTitle:"Care, organized.",dashboardDescription:"A live view of foundation activity and impact.",verifiedDonations:"Verified donations",pendingDonations:"Pending donations",pendingApplications:"Pending applications",sixMonthTrend:"Monthly trend · last six months",donationStatus:"Donation status",currentRecords:"Current records",programStatus:"Program status",createProgram:"Create program",reviewDonations:"Review donations",reviewVolunteers:"Review volunteers",viewMessages:"View messages",recentDonations:"Recent donations",nothingToShow:"Nothing to show yet.",viewAll:"View all"});
Object.assign(copy.bn,{overview:"সারসংক্ষেপ",adminWelcomeTitle:"সেবার কাজ গুছিয়ে এগিয়ে নিন।",dashboardDescription:"ফাউন্ডেশনের কার্যক্রম ও প্রভাবের হালনাগাদ চিত্র।",verifiedDonations:"যাচাইকৃত অনুদান",pendingDonations:"অপেক্ষমাণ অনুদান",pendingApplications:"অপেক্ষমাণ আবেদন",sixMonthTrend:"মাসভিত্তিক প্রবণতা · গত ছয় মাস",donationStatus:"অনুদানের অবস্থা",currentRecords:"বর্তমান রেকর্ড",programStatus:"কার্যক্রমের অবস্থা",createProgram:"কার্যক্রম তৈরি",reviewDonations:"অনুদান পর্যালোচনা",reviewVolunteers:"স্বেচ্ছাসেবক আবেদন পর্যালোচনা",viewMessages:"বার্তা দেখুন",recentDonations:"সাম্প্রতিক অনুদান",nothingToShow:"এখনো দেখানোর মতো কিছু নেই।",viewAll:"সব দেখুন"});

Object.assign(copy.en,{uploaded:"Uploaded",openImage:"Open image",facebookUrl:"Facebook URL",instagramUrl:"Instagram URL",youtubeUrl:"YouTube URL",tryAnotherSearch:"Try another search or check back soon."});
Object.assign(copy.bn,{uploaded:"আপলোড হয়েছে",openImage:"ছবি খুলুন",facebookUrl:"Facebook URL",instagramUrl:"Instagram URL",youtubeUrl:"YouTube URL",tryAnotherSearch:"অন্যভাবে খুঁজুন অথবা পরে আবার দেখুন।"});

Object.assign(copy.en,{referenceProgram:"Reference / Program",payment_initiated:"Initiated",payment_validated:"Validated",payment_risk_review:"Risk review",payment_failed:"Failed",payment_cancelled:"Cancelled",payment_refunded:"Refunded","admin note":"Admin note","last sign in":"Last sign in","member since":"Member since","transaction reference":"Transaction reference"});
Object.assign(copy.bn,{referenceProgram:"রেফারেন্স / কার্যক্রম",payment_initiated:"শুরু হয়েছে",payment_validated:"যাচাইকৃত",payment_risk_review:"ঝুঁকি পর্যালোচনা",payment_failed:"ব্যর্থ",payment_cancelled:"বাতিল",payment_refunded:"ফেরত দেওয়া","admin note":"অ্যাডমিন নোট","last sign in":"সর্বশেষ সাইন ইন","member since":"সদস্য হয়েছেন","transaction reference":"লেনদেনের রেফারেন্স"});

Object.assign(copy.en,{thankYou:"Thank you",volunteerSuccessTitle:"Your application is with us.",volunteerSuccessBody:"Our team will review your volunteer application and contact you with next steps."});
Object.assign(copy.bn,{thankYou:"ধন্যবাদ",volunteerSuccessTitle:"আপনার আবেদনটি আমরা পেয়েছি।",volunteerSuccessBody:"আমাদের দল আবেদনটি পর্যালোচনা করে পরবর্তী পদক্ষেপ জানাতে আপনার সঙ্গে যোগাযোগ করবে।"});
Object.assign(copy.en,{visitWebsite:"Visit website",visitProfile:"Visit profile"});
Object.assign(copy.bn,{visitWebsite:"ওয়েবসাইট দেখুন",visitProfile:"প্রোফাইল দেখুন"});

type LanguageContextValue={language:Language;setLanguage:(language:Language)=>void;t:(key:string)=>string};
const LanguageContext=createContext<LanguageContextValue>({language:"en",setLanguage:()=>undefined,t:key=>copy.en[key]??key});
export function LanguageProvider({children}:{children:React.ReactNode}){
 const [language,setLanguageState]=useState<Language>("en");
 useEffect(()=>{setLanguageState(readLanguagePreference(window.localStorage))},[]);
 useEffect(()=>{document.documentElement.lang=language;writeLanguagePreference(window.localStorage,language)},[language]);
 const value=useMemo(()=>({language,setLanguage:(next:Language)=>setLanguageState(next),t:(key:string)=>copy[language][key]??copy.en[key]??key}),[language]);
 return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage(){return useContext(LanguageContext)}
export function LanguageText({k}:{k:string}){const {t}=useLanguage();return <>{t(k)}</>}
export function LanguageSwitcher(){const {language,setLanguage,t}=useLanguage();return <label className="language-switcher"><span className="sr-only">{t("languageSelected")}</span><select aria-label={t("languageSelected")} value={language} onChange={event=>setLanguage(event.target.value as Language)}><option value="en">{t("languageEnglish")}</option><option value="bn">{t("languageBangla")}</option></select></label>}

export function PageIntro({page}:{page:"about"|"programs"|"events"|"notices"|"contact"|"volunteer"|"gallery"|"donate"}){const {t}=useLanguage();const map={about:["aboutEyebrow","aboutTitle","aboutDescription"],programs:["programsEyebrow","programsTitle","programsDescription"],events:["eventsEyebrow","eventsTitle","eventsDescription"],notices:["noticesEyebrow","noticesTitle","noticesDescription"],contact:["contactEyebrow","contactTitle","contactDescription"],volunteer:["volunteerEyebrow","volunteerTitle","volunteerDescription"],gallery:["galleryEyebrow","galleryTitle","galleryDescription"],donate:["donateEyebrow","donateTitle","donateDescription"]} as const;const [eyebrow,title,description]=map[page];return <header className="ngo-hero"><p className="eyebrow">{t(eyebrow)}</p><h1>{t(title)}</h1><p>{t(description)}</p></header>}
