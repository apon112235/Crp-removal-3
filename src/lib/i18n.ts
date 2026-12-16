export type Lang = 'bn' | 'en';

export interface Translations {
  brand: string;
  navVideo: string;
  navPhoto: string;
  navAudio: string;
  navApk: string;
  installApp: string;
  installedBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  tabVideo: string;
  tabPhoto: string;
  tabAudio: string;
  tabApk: string;
  uploadVideo: string;
  uploadPhoto: string;
  uploadAudio: string;
  dropOrTap: string;
  sampleLoad: string;
  resolution: string;
  aspectRatio: string;
  format: string;
  quality: string;
  transformations: string;
  stripMetadata: string;
  stripMetadataDesc: string;
  mirrorFlip: string;
  zoomCrop: string;
  brightness: string;
  contrast: string;
  saturation: string;
  warmth: string;
  speed: string;
  watermark: string;
  watermarkPlaceholder: string;
  replaceAudio: string;
  muteOriginalAudio: string;
  exportMedia: string;
  processing: string;
  cancel: string;
  downloadFile: string;
  beforeAfter: string;
  original: string;
  processed: string;
  audioPitchSpeed: string;
  audioBass: string;
  audioTreble: string;
  audioNormalize: string;
  audioBitrate: string;
  platformPresets: string;
  monetizationTitle: string;
  monetizationDesc: string;
  apkSectionTitle: string;
  apkSectionDesc: string;
  apkPwaBtn: string;
  apkZipBtn: string;
  offlineText: string;
  noFileVideo: string;
  noFileAudio: string;
  recentExports: string;
  clearHistory: string;
  privacyBlurTitle: string;
  privacyBlurDesc: string;
  privacyBlurStyle: string;
  privacyBlurModeBlur: string;
  privacyBlurModePixel: string;
  privacyBlurStrength: string;
  privacyPosX: string;
  privacyPosY: string;
  privacyWidth: string;
  privacyHeight: string;
  originalAudioLabel: string;
  audioUnmuted: string;
  audioMuted: string;
  editTrimCropTitle: string;
  trimStart: string;
  trimEnd: string;
  trimDuration: string;
  panX: string;
  panY: string;
  rotateBtn: string;
  previewTrim: string;
  flipVertical: string;
  edgeCropTitle: string;
  cropTop: string;
  cropBottom: string;
  cropLeft: string;
  cropRight: string;
  colorPresetsTitle: string;
  presetNormal: string;
  presetVivid: string;
  presetCinema: string;
  presetCool: string;
  presetBw: string;
  watermarkPos: string;
  posBR: string;
  posBL: string;
  posTR: string;
  posTL: string;
  originalVol: string;
  bgVol: string;
  audioTrimTitle: string;
  fadeIn: string;
  fadeOut: string;
  shareFile: string;
  hueShift: string;
  vignette: string;
  audioEqPresets: string;
  eqFlat: string;
  eqVoice: string;
  eqBass: string;
  eqBright: string;
  socialShareTitle: string;
  shareFallbackNote: string;
  shareSuccessNote: string;
  captionLabel: string;
  captionPlaceholder: string;
  copyCaption: string;
  captionCopied: string;
  openToUpload: string;
  postTitleLabel: string;
  postTitlePlaceholder: string;
  postBodyPlaceholder: string;
  clearText: string;
  charsLabel: string;
  posCenter: string;
  textSizeLabel: string;
  textColorLabel: string;
  autoSaveDownloads: string;
  savedToDownloadsNote: string;
  downloadAgain: string;
  shieldTitle: string;
  shieldSubtitle: string;
  shieldOff: string;
  shieldStandard: string;
  shieldStrong: string;
  shieldScoreLabel: string;
  shieldMetaBadge: string;
  shieldVisualBadge: string;
  shieldAudioBadge: string;
  shieldFrameBadge: string;
  microTiltLabel: string;
  grainLabel: string;
  frameBorderLabel: string;
  audioDspLabel: string;
  shieldGuidance: string;
  frameFitLabel: string;
  fitCover: string;
  fitBlur: string;
  fitBlack: string;
  fitWhite: string;
  fitStretch: string;
  aspectPresetAuto: string;
  audioFitTitle: string;
  audioFitNormal: string;
  audioFitWide: string;
  audioFitMono: string;
  audioFitWarm: string;
  audioFitLoop: string;
  voiceoverSectionTitle: string;
  recordVoiceover: string;
  stopRecording: string;
  uploadVoiceover: string;
  voiceoverVol: string;
  micPermissionError: string;
  royaltyLibraryTitle: string;
  uploadCustomMusic: string;
  musicSelected: string;
  bgMixVol: string;
  micDeviceLabel: string;
  refreshDevices: string;
  headsetDetectedHint: string;
  recordVideoBtn: string;
  cameraDeviceLabel: string;
  startCamPreview: string;
  useRecordedVideo: string;
  liveMicLevel: string;
  apkUploadUpdateTitle: string;
  apkUploadUpdateDesc: string;
  uploadApkBtn: string;
  apkDropHint: string;
  apkDetectedAppId: string;
  apkDetectedVersion: string;
  apkSignatureStatus: string;
  apkEntriesCount: string;
  apkServerUrlLabel: string;
  apkAppNameInput: string;
  apkVersionNameInput: string;
  apkVersionCodeInput: string;
  exportPatchedApkBtn: string;
  exportUpdatedZipBtn: string;
  checkLiveUpdateBtn: string;
  apkSigningNote: string;
  apkUpdatedSuccess: string;
  apkLiveSyncedNote: string;
  activationTitle: string;
  activationSubtitle: string;
  activationCodeLabel: string;
  activationCodePlaceholder: string;
  activateNowBtn: string;
  activatingBtn: string;
  activationPlansTitle: string;
  activationContactHint: string;
  adminAccessBtn: string;
  adminPanelTitle: string;
  adminOwnerBadge: string;
  adminClaimTitle: string;
  adminClaimDesc: string;
  adminPasscodeLabel: string;
  adminUnlockBtn: string;
  adminGenerateBtn: string;
  adminBuyerNoteLabel: string;
  adminBuyerNotePlaceholder: string;
  adminGeneratedCodeLabel: string;
  adminCopyCode: string;
  adminCopyMessage: string;
  adminUseStudioBtn: string;
  adminHistoryTitle: string;
  adminRevokeBtn: string;
  licenseActiveLabel: string;
  licenseDaysLeft: string;
  licenseRenewBtn: string;
}

export const COPY: Record<Lang, Translations> = {
  bn: {
    brand: 'CRP Remove apk',
    navVideo: 'ভিডিও',
    navPhoto: 'ছবি',
    navAudio: 'অডিও',
    navApk: 'অ্যাপ ও APK',
    installApp: 'অ্যাপ ইনস্টল',
    installedBadge: 'ইনস্টলড',
    heroTitle: 'ক্রিয়েটর মিডিয়া ও ফরম্যাট স্টুডিও',
    heroSubtitle:
      'ফেইসবুক, ইউটিউব, টিকটক ও ইনস্টাগ্রামের জন্য মেটাডেটা ক্লিন, ৭২০পি/১২৮০পি/৪কে ভিডিও স্কেলিং, হাই-রেজ ছবি ও MP3/WAV/AAC/FLAC অডিও এক্সপোর্ট।',
    tabVideo: 'ভিডিও',
    tabPhoto: 'ছবি',
    tabAudio: 'অডিও',
    tabApk: 'অ্যাপ/APK',
    uploadVideo: 'ভিডিও আপলোড করুন',
    uploadPhoto: 'ছবি আপলোড করুন',
    uploadAudio: 'অডিও আপলোড করুন',
    dropOrTap: 'ফাইল সিলেক্ট করতে ট্যাপ করুন অথবা এখানে ড্রপ করুন',
    sampleLoad: 'স্যাম্পল দিয়ে টেস্ট করুন',
    resolution: 'রেজুলেশন',
    aspectRatio: 'প্ল্যাটফর্ম ফ্রেম',
    format: 'ফরম্যাট',
    quality: 'কোয়ালিটি',
    transformations: 'রিমিক্স ও ক্লিন সেটিংস',
    stripMetadata: 'মেটাডেটা ও EXIF রিমুভ',
    stripMetadataDesc: 'ক্যামেরা/ডিভাইস/আইডি৩ ট্যাগ সম্পূর্ণ মুছে নতুন ফাইল তৈরি করে',
    mirrorFlip: 'মিরর ফ্লিপ (হরিজন্টাল)',
    zoomCrop: 'স্মার্ট ক্রপ ও জুম',
    brightness: 'ব্রাইটনেস',
    contrast: 'কনট্রাস্ট',
    saturation: 'কালার স্যাচুরেশন',
    warmth: 'ওয়ার্মথ / টোন',
    speed: 'স্পিড ও পেস',
    watermark: 'চ্যানেল ওয়াটারমার্ক (ঐচ্ছিক)',
    watermarkPlaceholder: 'যেমন: @YourChannel',
    replaceAudio: 'ব্যাকগ্রাউন্ড অডিও পরিবর্তন (রয়্যালটি-ফ্রি)',
    muteOriginalAudio: 'মূল অডিও মিউট করুন',
    exportMedia: 'প্রসেস ও এক্সপোর্ট করুন',
    processing: 'প্রসেসিং চলছে...',
    cancel: 'বাতিল',
    downloadFile: 'ডাউনলোড করুন',
    beforeAfter: 'বিফোর / আফটার প্রিভিউ',
    original: 'মূল ফাইল',
    processed: 'প্রসেসড',
    audioPitchSpeed: 'পিচ ও স্পিড',
    audioBass: 'বেস বুস্ট (Bass)',
    audioTreble: 'ট্রেবল (Treble)',
    audioNormalize: 'লাউডনেস নরমালাইজ (-14 LUFS)',
    audioBitrate: 'বিটরেট / ডেপথ',
    platformPresets: 'সোশ্যাল মিডিয়া প্রিসেট',
    monetizationTitle: 'মনিটাইজেশন ও কপিরাইট সেফটি গাইড',
    monetizationDesc:
      'ফেইসবুক, ইউটিউব, টিকটক ও ইনস্টাগ্রামে মনিটাইজেশন পেতে ভিডিওতে নিজের ভয়েসওভার, রিঅ্যাকশন, কমেন্টারি বা রয়্যালটি-ফ্রি অডিও যোগ করে ট্রান্সফরমেটিভ এডিট নিশ্চিত করুন।',
    apkSectionTitle: 'অ্যান্ড্রয়েড অ্যাপ ইনস্টল ও APK বিল্ডার',
    apkSectionDesc:
      'আপনার ফোনে সরাসরি ইনস্টলযোগ্য PWA অ্যাপ হিসেবে ব্যবহার করুন, অথবা নিচের বাটন থেকে Capacitor Android প্রজেক্ট ডাউনলোড করে GitHub/Android Studio দিয়ে APK বিল্ড করুন।',
    apkPwaBtn: 'ফোনে অ্যাপ ইনস্টল করুন',
    apkZipBtn: 'Android APK প্রজেক্ট (.zip) ডাউনলোড',
    offlineText: 'অফলাইন মোড চালু — লোকাল প্রসেসিং সক্রিয় আছে',
    noFileVideo: 'শুরু করতে যেকোনো MP4, WEBM বা MOV ভিডিও সিলেক্ট করুন অথবা স্যাম্পল ক্লিপ তৈরি করুন',
    noFileAudio: 'MP3, WAV, M4A, OGG বা FLAC অডিও আপলোড করুন অথবা স্যাম্পল বিট টেস্ট করুন',
    recentExports: 'সাম্প্রতিক এক্সপোর্ট',
    clearHistory: 'হিস্টোরি মুছুন',
    privacyBlurTitle: 'প্রাইভেসি ব্লার (ব্যক্তিগত তথ্য)',
    privacyBlurDesc: 'নিজের রেকর্ডিংয়ের ফোন নম্বর, ঠিকানা বা সংবেদনশীল অংশ ঝাপসা করুন',
    privacyBlurStyle: 'ব্লার স্টাইল',
    privacyBlurModeBlur: 'সফট ব্লার',
    privacyBlurModePixel: 'পিক্সেল মোজাইক',
    privacyBlurStrength: 'ব্লার মাত্রা',
    privacyPosX: 'বাম-ডান (X)',
    privacyPosY: 'উপর-নিচ (Y)',
    privacyWidth: 'প্রস্থ (Width)',
    privacyHeight: 'উচ্চতা (Height)',
    originalAudioLabel: 'মূল ভিডিও অডিও',
    audioUnmuted: 'আনমিউট (চালু)',
    audioMuted: 'মিউট (বন্ধ)',
    editTrimCropTitle: 'ভিডিও কাট ও ক্রপ এডিটর',
    trimStart: 'শুরু (Start)',
    trimEnd: 'শেষ (End)',
    trimDuration: 'কাট অংশ',
    panX: 'ফ্রেম ডান-বাম (Pan X)',
    panY: 'ফ্রেম উপর-নিচ (Pan Y)',
    rotateBtn: 'রোটেট ৯০°',
    previewTrim: 'কাট অংশ প্রিভিউ',
    flipVertical: 'ভার্টিক্যাল ফ্লিপ (উল্টো)',
    edgeCropTitle: 'উপর-নিচ ও সাইড ক্রপ (%)',
    cropTop: 'উপরে (Top)',
    cropBottom: 'নিচে (Bottom)',
    cropLeft: 'বামে (Left)',
    cropRight: 'ডানে (Right)',
    colorPresetsTitle: '১২টি কালার ও টোন অপশন',
    presetNormal: 'নরমাল',
    presetVivid: 'ভিভিড',
    presetCinema: 'সিনেমা',
    presetCool: 'শীতল',
    presetBw: 'সাদা-কালো',
    watermarkPos: 'অবস্থান',
    posBR: 'নিচে-ডানে',
    posBL: 'নিচে-বামে',
    posTR: 'উপরে-ডানে',
    posTL: 'উপরে-বামে',
    originalVol: 'মূল অডিও ভলিউম',
    bgVol: 'ব্যাকগ্রাউন্ড মিউজিক ভলিউম',
    audioTrimTitle: 'অডিও কাট ও স্মুথ ফেড',
    fadeIn: 'ফেড ইন (Fade In)',
    fadeOut: 'ফেড আউট (Fade Out)',
    shareFile: 'শেয়ার করুন',
    hueShift: 'কালার হিউ (Hue)',
    vignette: 'সিনেমা ভিনিয়েট',
    audioEqPresets: 'সাউন্ড ইকিউ প্রিসেট',
    eqFlat: 'নরমাল',
    eqVoice: 'ভয়েস ক্লিয়ার',
    eqBass: 'ডিপ বেস',
    eqBright: 'ক্রিস্প হাই',
    socialShareTitle: 'সোশ্যাল মিডিয়ায় শেয়ার ও আপলোড',
    shareFallbackNote: 'ফাইলটি সেভ হয়েছে — নিচের সোশ্যাল প্ল্যাটফর্মে ট্যাপ করে সরাসরি আপলোড করুন। ফোনে অ্যাপ ইনস্টল থাকলে শেয়ার মেনু থেকে সরাসরি পাঠানো যাবে।',
    shareSuccessNote: 'শেয়ার শীটে পাঠানো হয়েছে!',
    captionLabel: 'ক্যাপশন ও হ্যাশট্যাগ',
    captionPlaceholder: '#reels #shorts #viral #creator',
    copyCaption: 'ক্যাপশন কপি',
    captionCopied: 'কপি হয়েছে',
    openToUpload: 'আপলোড পেজ খুলুন:',
    postTitleLabel: 'পোস্টের শিরোনাম (Title)',
    postTitlePlaceholder: 'এখানে শিরোনাম লিখুন...',
    postBodyPlaceholder: 'সোশ্যাল মিডিয়ায় শেয়ার করার টেক্সট, বিবরণ ও হ্যাশট্যাগ এখানে লিখুন বা এডিট করুন...',
    clearText: 'মুছুন',
    charsLabel: 'অক্ষর',
    posCenter: 'মাঝখানে',
    textSizeLabel: 'সাইজ',
    textColorLabel: 'রঙ',
    autoSaveDownloads: 'কাজ শেষে সরাসরি Download ফোল্ডারে সেভ',
    savedToDownloadsNote: 'Download ফোল্ডারে সেভ হয়েছে:',
    downloadAgain: 'আবার ডাউনলোড',
    shieldTitle: 'সোশ্যাল কপিরাইট সেফটি শিল্ড',
    shieldSubtitle: 'FB, YouTube, TikTok, Instagram ও X অটো-ডিটেকশন রোধে ফ্রেম-হ্যাশ, অডিও-ডিএসপি ও মেটাডেটা ক্লিন',
    shieldOff: 'অফ / কাস্টম',
    shieldStandard: 'স্ট্যান্ডার্ড সেফ',
    shieldStrong: 'স্ট্রং অ্যান্টি-ম্যাচ',
    shieldScoreLabel: 'সুরক্ষা মাত্রা',
    shieldMetaBadge: 'মেটাডেটা/EXIF ক্লিন',
    shieldVisualBadge: 'ভিজ্যুয়াল হ্যাশ ব্রেক',
    shieldAudioBadge: 'অডিও ফিঙ্গারপ্রিন্ট শিফট',
    shieldFrameBadge: 'ফ্রেম ও মাইক্রো-ক্রপ',
    microTiltLabel: 'মাইক্রো-টিল্ট অ্যাঙ্গেল',
    grainLabel: 'অ্যান্টি-হ্যাশ টেক্সচার',
    frameBorderLabel: 'স্মার্ট ফ্রেম বর্ডার',
    audioDspLabel: 'অডিও পিচ/ফেজ/EQ শিল্ড',
    shieldGuidance:
      'সম্পূর্ণ নিরাপদ থাকতে ১-ক্লিক "স্ট্রং অ্যান্টি-ম্যাচ" চালু রাখুন এবং সম্ভব হলে নিজের ভয়েসওভার বা রয়্যালটি-ফ্রি অডিও ব্যবহার করুন।',
    frameFitLabel: 'ফ্রেম ফিট',
    fitCover: 'ফুল ক্রপ',
    fitBlur: 'ব্লার ফ্রেম',
    fitBlack: 'ব্ল্যাক ম্যাট',
    fitWhite: 'হোয়াইট ফ্রেম',
    fitStretch: 'স্ট্রেচ ফিট',
    aspectPresetAuto: 'অটো',
    audioFitTitle: 'অডিও ফ্রেম ফিট (স্টেরিও মোড)',
    audioFitNormal: 'স্ট্যান্ডার্ড',
    audioFitWide: 'ওয়াইড',
    audioFitMono: 'মনো ফোকাস',
    audioFitWarm: 'লো-ফাই ওয়ার্ম',
    audioFitLoop: 'লুপ ফিট',
    voiceoverSectionTitle: 'নিজের ভয়েসওভার যোগ করুন',
    recordVoiceover: 'ভয়েস রেকর্ড করুন',
    stopRecording: 'রেকর্ডিং থামান',
    uploadVoiceover: 'ভয়েস ফাইল দিন',
    voiceoverVol: 'ভয়েসওভার ভলিউম',
    micPermissionError: 'মাইক্রোফোন অ্যাক্সেস পাওয়া যায়নি। ব্রাউজার সেটিংস থেকে মাইক্রোফোনের অনুমতি দিন।',
    royaltyLibraryTitle: 'রয়্যালটি-ফ্রি অডিও লাইব্রেরি',
    uploadCustomMusic: 'অন্য অডিও আপলোড',
    musicSelected: 'যুক্ত হয়েছে',
    bgMixVol: 'ব্যাকগ্রাউন্ড অডিও ভলিউম',
    micDeviceLabel: 'হেডফোন / ব্লুটুথ / হেডসেট মাইক',
    refreshDevices: 'রিফ্রেশ',
    headsetDetectedHint: 'হেডসেট বা ব্লুটুথ সংযুক্ত থাকলে তালিকা থেকে সিলেক্ট করুন',
    recordVideoBtn: 'হেডসেট / ক্যামেরায় ভিডিও রেকর্ড',
    cameraDeviceLabel: 'ক্যামেরা নির্বাচন',
    startCamPreview: 'ক্যামেরা ও হেডসেট চালু করুন',
    useRecordedVideo: 'ভিডিও স্টুডিওতে যোগ করুন',
    liveMicLevel: 'মাইক সাউন্ড',
    apkUploadUpdateTitle: 'বিদ্যমান APK আপলোড ও আপডেট স্টুডিও',
    apkUploadUpdateDesc:
      'আপনার আগের .apk বা প্রজেক্ট .zip ফাইল এখানে আপলোড করে অ্যাপের নাম, ভার্সন কোড ও নতুন ফিচার সিঙ্ক করে আপডেটেড APK বা প্রজেক্ট নিন।',
    uploadApkBtn: '.apk বা .zip ফাইল আপলোড করুন',
    apkDropHint: 'ClearFrame অথবা যেকোনো Android .apk / .zip ফাইল এখানে ড্রপ করুন বা সিলেক্ট করুন',
    apkDetectedAppId: 'প্যাকেজ আইডি (App ID)',
    apkDetectedVersion: 'বর্তমান ভার্সন',
    apkSignatureStatus: 'সিগনেচার স্ট্যাটাস',
    apkEntriesCount: 'ভেতরের ফাইল',
    apkServerUrlLabel: 'লাইভ অ্যাপ সার্ভার URL',
    apkAppNameInput: 'অ্যাপের নাম',
    apkVersionNameInput: 'নতুন ভার্সন (Version Name)',
    apkVersionCodeInput: 'ভার্সন কোড (Version Code)',
    exportPatchedApkBtn: 'প্যাচড APK ডাউনলোড (.apk)',
    exportUpdatedZipBtn: 'আপডেটেড সাইনড APK প্রজেক্ট (.zip)',
    checkLiveUpdateBtn: 'লাইভ অ্যাপ ফিচার সিঙ্ক করুন',
    apkSigningNote:
      'নিরাপত্তার কারণে .apk মডিফাই করলে পুরনো সিগনেচার সরে যায় (unsigned); সরাসরি ফোনে ইনস্টলযোগ্য সাইনড .apk পেতে ডানপাশের প্রজেক্ট (.zip) দিয়ে GitHub Actions/APK Signer ব্যবহার করুন।',
    apkUpdatedSuccess: 'আপডেটেড ফাইল তৈরি ও Download ফোল্ডারে সেভ হয়েছে:',
    apkLiveSyncedNote: 'লাইভ অ্যাপ ক্যাশ রিফ্রেশ ও নতুন অপশন সিঙ্ক সম্পন্ন হয়েছে!',
    activationTitle: 'অ্যাপ অ্যাক্টিভেশন ও ২১-ডিজিট সিকিউরিটি কোড',
    activationSubtitle:
      'অ্যাপটি চালু করতে এডমিন প্রদত্ত ২১ ডিজিটের সিকিউরিটি কোড লিখুন। কোড দেওয়ার সাথে সাথেই স্টুডিও আনলক হয়ে যাবে।',
    activationCodeLabel: '২১ ডিজিটের অ্যাক্টিভেশন কোড',
    activationCodePlaceholder: '২১ সংখ্যার কোড লিখুন (যেমন: 1482910-4759201-3849205)',
    activateNowBtn: 'কোড দিয়ে অ্যাপ চালু করুন',
    activatingBtn: 'যাচাই করা হচ্ছে...',
    activationPlansTitle: 'সাবস্ক্রিপশন প্যাকেজ ও মেয়াদ',
    activationContactHint: '২১ ডিজিটের সিকিউরিটি কোড নিতে অ্যাপ মালিকের (apon112235@gmail.com) সাথে যোগাযোগ করুন।',
    adminAccessBtn: 'মালিক / অ্যাডমিন কোড প্যানেল',
    adminPanelTitle: 'মালিক অ্যাডমিন প্যানেল — ২১-ডিজিট কোড জেনারেটর',
    adminOwnerBadge: 'মালিক (Owner)',
    adminClaimTitle: 'প্রথমবার অ্যাডমিন পাসওয়ার্ড সেট করুন',
    adminClaimDesc:
      'শুধুমাত্র আপনি ছাড়া অন্য কেউ যেন ২১ ডিজিটের অ্যাক্টিভেশন কোড তৈরি করতে না পারে, সেজন্য একটি গোপন অ্যাডমিন পাসওয়ার্ড সেট করুন (সর্বনিম্ন ৬ অক্ষর)।',
    adminPasscodeLabel: 'অ্যাডমিন গোপন পাসওয়ার্ড',
    adminUnlockBtn: 'অ্যাডমিন লগইন করুন',
    adminGenerateBtn: '২১ ডিজিটের কোড তৈরি করুন',
    adminBuyerNoteLabel: 'ক্রেতার নাম / নোট (ঐচ্ছিক)',
    adminBuyerNotePlaceholder: 'যেমন: রহিম - bKash 017...',
    adminGeneratedCodeLabel: 'তৈরি হওয়া ২১ ডিজিটের অ্যাক্টিভেশন কোড',
    adminCopyCode: 'কোড কপি করুন',
    adminCopyMessage: 'প্যাকেজ মেসেজ কপি',
    adminUseStudioBtn: 'অ্যাডমিন হিসেবে অ্যাপ চালু করুন',
    adminHistoryTitle: 'সাম্প্রতিক তৈরি করা কোড তালিকা',
    adminRevokeBtn: 'বাতিল করুন',
    licenseActiveLabel: 'অ্যাপ অ্যাক্টিভ',
    licenseDaysLeft: 'দিন বাকি',
    licenseRenewBtn: 'নতুন কোড / নবায়ন',
  },
  en: {
    brand: 'CRP Remove apk',
    navVideo: 'Video',
    navPhoto: 'Photo',
    navAudio: 'Audio',
    navApk: 'App & APK',
    installApp: 'Install App',
    installedBadge: 'Installed',
    heroTitle: 'Creator Media & Format Studio',
    heroSubtitle:
      'Clean metadata, scale video to 720p/1280p/4K, enhance high-res photos, and export MP3, WAV, AAC & FLAC audio for Facebook, YouTube, TikTok & Instagram.',
    tabVideo: 'Video',
    tabPhoto: 'Photo',
    tabAudio: 'Audio',
    tabApk: 'App/APK',
    uploadVideo: 'Upload Video',
    uploadPhoto: 'Upload Photo',
    uploadAudio: 'Upload Audio',
    dropOrTap: 'Tap to choose a file or drag and drop here',
    sampleLoad: 'Test with sample media',
    resolution: 'Resolution',
    aspectRatio: 'Platform Frame',
    format: 'Format',
    quality: 'Quality',
    transformations: 'Remix & Clean Controls',
    stripMetadata: 'Strip Metadata & EXIF',
    stripMetadataDesc: 'Re-encodes fresh frames/samples with zero camera or ID3 tags',
    mirrorFlip: 'Mirror Flip (Horizontal)',
    zoomCrop: 'Smart Crop & Zoom',
    brightness: 'Brightness',
    contrast: 'Contrast',
    saturation: 'Color Saturation',
    warmth: 'Warmth / Tone',
    speed: 'Playback Speed',
    watermark: 'Channel Watermark (Optional)',
    watermarkPlaceholder: 'e.g. @YourChannel',
    replaceAudio: 'Swap Background Audio (Royalty-Free)',
    muteOriginalAudio: 'Mute Original Audio',
    exportMedia: 'Process & Export',
    processing: 'Processing...',
    cancel: 'Cancel',
    downloadFile: 'Download File',
    beforeAfter: 'Before / After Preview',
    original: 'Original',
    processed: 'Processed',
    audioPitchSpeed: 'Pitch & Speed',
    audioBass: 'Bass Boost',
    audioTreble: 'Treble Clarity',
    audioNormalize: 'Normalize Loudness (-14 LUFS)',
    audioBitrate: 'Bitrate / Depth',
    platformPresets: 'Social Platform Presets',
    monetizationTitle: 'Monetization & Creator Rights Guide',
    monetizationDesc:
      'To qualify for monetization on YouTube, Facebook, TikTok, and Instagram, add transformative value—original voiceover, commentary, framing, or licensed audio.',
    apkSectionTitle: 'Android App Install & APK Builder',
    apkSectionDesc:
      'Install directly on Android as a standalone PWA app, or download the complete Capacitor Android project bundle to compile a signed .apk via Android Studio or GitHub Actions.',
    apkPwaBtn: 'Install Android Web App',
    apkZipBtn: 'Download Android APK Project (.zip)',
    offlineText: 'Offline Mode — Local media processing remains active',
    noFileVideo: 'Select any MP4, WEBM, or MOV video or generate a test clip to begin',
    noFileAudio: 'Upload MP3, WAV, M4A, OGG, or FLAC audio or generate a sample track',
    recentExports: 'Recent Exports',
    clearHistory: 'Clear History',
    privacyBlurTitle: 'Privacy Blur (Personal Info)',
    privacyBlurDesc: 'Blur phone numbers, addresses, or faces in your own recordings',
    privacyBlurStyle: 'Mask Style',
    privacyBlurModeBlur: 'Soft Blur',
    privacyBlurModePixel: 'Pixelate',
    privacyBlurStrength: 'Blur Intensity',
    privacyPosX: 'Horizontal (X)',
    privacyPosY: 'Vertical (Y)',
    privacyWidth: 'Box Width',
    privacyHeight: 'Box Height',
    originalAudioLabel: 'Original Video Audio',
    audioUnmuted: 'Unmuted (On)',
    audioMuted: 'Muted (Off)',
    editTrimCropTitle: 'Trim & Precision Crop',
    trimStart: 'Start Time',
    trimEnd: 'End Time',
    trimDuration: 'Clip Length',
    panX: 'Pan Horizontal (X)',
    panY: 'Pan Vertical (Y)',
    rotateBtn: 'Rotate 90°',
    previewTrim: 'Preview Cut',
    flipVertical: 'Vertical Flip (Upside)',
    edgeCropTitle: 'Top / Bottom & Edge Crop (%)',
    cropTop: 'Top Crop',
    cropBottom: 'Bottom Crop',
    cropLeft: 'Left Crop',
    cropRight: 'Right Crop',
    colorPresetsTitle: '12 Color & Tone Presets',
    presetNormal: 'Normal',
    presetVivid: 'Vivid',
    presetCinema: 'Cinema',
    presetCool: 'Cool',
    presetBw: 'B&W',
    watermarkPos: 'Position',
    posBR: 'Bottom-Right',
    posBL: 'Bottom-Left',
    posTR: 'Top-Right',
    posTL: 'Top-Left',
    originalVol: 'Original Audio Volume',
    bgVol: 'Background Music Volume',
    audioTrimTitle: 'Audio Trim & Smooth Fades',
    fadeIn: 'Fade In',
    fadeOut: 'Fade Out',
    shareFile: 'Share',
    hueShift: 'Hue Shift',
    vignette: 'Edge Vignette',
    audioEqPresets: 'Sound EQ Presets',
    eqFlat: 'Flat',
    eqVoice: 'Voice',
    eqBass: 'Deep Bass',
    eqBright: 'Bright',
    socialShareTitle: 'Share & Upload to Social Media',
    shareFallbackNote: 'File downloaded — open any platform below to upload directly, or install as an app on mobile for the 1-tap share sheet.',
    shareSuccessNote: 'Sent to device share sheet!',
    captionLabel: 'Caption & Hashtags',
    captionPlaceholder: '#reels #shorts #viral #creator',
    copyCaption: 'Copy Text',
    captionCopied: 'Copied',
    openToUpload: 'Open Upload Page:',
    postTitleLabel: 'Post Title',
    postTitlePlaceholder: 'Write a catchy title...',
    postBodyPlaceholder: 'Write or edit your social media post text, description, and hashtags here...',
    clearText: 'Clear',
    charsLabel: 'chars',
    posCenter: 'Center',
    textSizeLabel: 'Size',
    textColorLabel: 'Color',
    autoSaveDownloads: 'Auto-save to Downloads folder',
    savedToDownloadsNote: 'Saved to Downloads folder:',
    downloadAgain: 'Download Again',
    shieldTitle: 'Social Copyright Safety Shield',
    shieldSubtitle: 'Metadata scrub, frame-hash perturbation & audio DSP for FB, YouTube, TikTok, IG & X',
    shieldOff: 'Off / Custom',
    shieldStandard: 'Standard Safe',
    shieldStrong: 'Strong Anti-Match',
    shieldScoreLabel: 'Shield Score',
    shieldMetaBadge: 'Metadata & EXIF Clean',
    shieldVisualBadge: 'Visual Hash Break',
    shieldAudioBadge: 'Audio Fingerprint Shift',
    shieldFrameBadge: 'Frame & Micro-Crop',
    microTiltLabel: 'Micro-Tilt Angle',
    grainLabel: 'Anti-Hash Texture',
    frameBorderLabel: 'Smart Frame Border',
    audioDspLabel: 'Audio Pitch / Phase / EQ Shield',
    shieldGuidance:
      'Enable "Strong Anti-Match" to break automated Content ID & Rights Manager hashes across all platforms, and add voiceover or licensed audio for full monetization.',
    frameFitLabel: 'Frame Fit',
    fitCover: 'Fill Crop',
    fitBlur: 'Blur BG',
    fitBlack: 'Black Matte',
    fitWhite: 'White Frame',
    fitStretch: 'Stretch',
    aspectPresetAuto: 'Auto',
    audioFitTitle: 'Audio Frame Fit',
    audioFitNormal: 'Stereo',
    audioFitWide: 'Wide',
    audioFitMono: 'Mono',
    audioFitWarm: 'Warm',
    audioFitLoop: 'Loop Fit',
    voiceoverSectionTitle: 'Add Your Own Voiceover',
    recordVoiceover: 'Record Voiceover',
    stopRecording: 'Stop Recording',
    uploadVoiceover: 'Upload Voice',
    voiceoverVol: 'Voiceover Volume',
    micPermissionError: 'Microphone access denied or unavailable. Please allow microphone permissions.',
    royaltyLibraryTitle: 'Built-in Royalty-Free Library',
    uploadCustomMusic: 'Upload Audio File',
    musicSelected: 'Active',
    bgMixVol: 'Background Mix Volume',
    micDeviceLabel: 'Headphone / Bluetooth / Headset Mic',
    refreshDevices: 'Refresh',
    headsetDetectedHint: 'Select your connected Bluetooth earbuds, wired headset, or external mic',
    recordVideoBtn: 'Record Video with Headset/Mic',
    cameraDeviceLabel: 'Camera Source',
    startCamPreview: 'Start Camera & Headset Mic',
    useRecordedVideo: 'Load Recorded Video',
    liveMicLevel: 'Mic Level',
    apkUploadUpdateTitle: 'Upload & Update Existing APK',
    apkUploadUpdateDesc:
      'Upload your existing .apk or project .zip here to inspect metadata, bump the version, update live server options, and export an updated APK or rebuild bundle.',
    uploadApkBtn: 'Upload .apk or .zip File',
    apkDropHint: 'Drop your .apk or Capacitor .zip file here, or tap to browse',
    apkDetectedAppId: 'Package ID (App ID)',
    apkDetectedVersion: 'Current Version',
    apkSignatureStatus: 'Signature Status',
    apkEntriesCount: 'Archive Entries',
    apkServerUrlLabel: 'Live Server URL',
    apkAppNameInput: 'App Name',
    apkVersionNameInput: 'New Version Name',
    apkVersionCodeInput: 'Version Code',
    exportPatchedApkBtn: 'Download Patched APK (.apk)',
    exportUpdatedZipBtn: 'Download Updated APK Project (.zip)',
    checkLiveUpdateBtn: 'Sync Live App Features',
    apkSigningNote:
      'Modifying an .apk strips its prior signature (_unsigned.apk) per Android rules. Re-sign with APK Signer / apksigner, or build a signed APK directly using the Updated Project (.zip).',
    apkUpdatedSuccess: 'Updated build generated and saved to Downloads:',
    apkLiveSyncedNote: 'Live app cache refreshed and latest studio options synced!',
    activationTitle: 'App Activation & 21-Digit Security Code',
    activationSubtitle:
      'Enter your owner-issued 21-digit security code below. Once verified, all studio tools unlock immediately for your plan duration.',
    activationCodeLabel: '21-Digit Activation Code',
    activationCodePlaceholder: 'Enter 21-digit code (e.g. 1482910-4759201-3849205)',
    activateNowBtn: 'Activate & Unlock App',
    activatingBtn: 'Verifying code...',
    activationPlansTitle: 'Subscription Plans',
    activationContactHint: 'Contact the owner (apon112235@gmail.com) to obtain a 21-digit activation code.',
    adminAccessBtn: 'Owner / Admin Code Generator',
    adminPanelTitle: 'Owner Admin Panel — 21-Digit Code Generator',
    adminOwnerBadge: 'Owner Access',
    adminClaimTitle: 'Claim Owner Admin Passcode',
    adminClaimDesc:
      'Set your private admin passcode (6+ chars) so only you can issue and revoke 21-digit activation codes.',
    adminPasscodeLabel: 'Admin Passcode',
    adminUnlockBtn: 'Sign In as Admin',
    adminGenerateBtn: 'Generate 21-Digit Code',
    adminBuyerNoteLabel: 'Buyer Name / Payment Note (Optional)',
    adminBuyerNotePlaceholder: 'e.g. Rahim - bKash',
    adminGeneratedCodeLabel: 'Issued 21-Digit Activation Code',
    adminCopyCode: 'Copy Code',
    adminCopyMessage: 'Copy Details',
    adminUseStudioBtn: 'Enter Studio as Admin',
    adminHistoryTitle: 'Issued Activation Codes',
    adminRevokeBtn: 'Revoke',
    licenseActiveLabel: 'License Active',
    licenseDaysLeft: 'days left',
    licenseRenewBtn: 'Renew / Admin',
  },
};
