import type { MisconceptionCode, UnderstandingLabel } from '../types/tutor';
import type { UiDictionary } from './conceptCard';

export const REFERENCE_ITERATIONS_HI: ReadonlyArray<{
  comparisonHi: string;
  updateHi: string;
  discardedRangeLabelHi: string;
}> = [
  {
    comparisonHi: 'array[4] = 23 < 31 (लक्ष्य 31 बड़ा है)',
    updateHi:
      'चूँकि array[4] < 31, अतः बायाँ भाग (0..4) त्याग कर low = mid + 1 = 5 निर्धारित करें (खोज क्षेत्र: 5..8)',
    discardedRangeLabelHi: 'सूचकांक 0..4 बहिष्कृत (त्यागे गए)',
  },
  {
    comparisonHi: 'array[6] = 38 > 31 (लक्ष्य 31 छोटा है)',
    updateHi:
      'चूँकि array[6] > 31, अतः दायाँ भाग (6..8) त्याग कर high = mid - 1 = 5 निर्धारित करें (खोज क्षेत्र: 5..5)',
    discardedRangeLabelHi: 'सूचकांक 6..8 बहिष्कृत (त्यागे गए)',
  },
  {
    comparisonHi: 'array[5] = 31 == 31 (लक्ष्य मिल गया!)',
    updateHi: 'सूचकांक 5 प्राप्त हुआ; कुल 3 मध्य तत्वों (mid) की जाँच संपन्न हुई',
    discardedRangeLabelHi: 'सूचकांक 5 पर लक्ष्य की पुष्टि हुई',
  },
];

export const EXTENSION_PROBLEMS_HI: ReadonlyArray<{
  titleHi: string;
  descriptionHi: string;
}> = [
  {
    titleHi: 'अनुपस्थित लक्ष्य (low > high)',
    descriptionHi:
      'सरणी [1, 4, 7, 10, 13] में लक्ष्य 6 की खोज; जब low > high हो जाता है, तब लूप समाप्त होकर -1 लौटाता है।',
  },
  {
    titleHi: 'बायाँ सीमा मिलान (Index 0)',
    descriptionHi: 'बाएँ छोर के सूचकांक 0 पर स्थित लक्ष्य तत्व 2 की सीधी पहचान।',
  },
  {
    titleHi: 'दायाँ सीमा मिलान (Index 6)',
    descriptionHi: 'दाएँ छोर के सूचकांक 6 पर स्थित लक्ष्य तत्व 27 की सीधी पहचान।',
  },
  {
    titleHi: 'एकल तत्व सरणी (Single Element)',
    descriptionHi: 'एकल तत्व वाली सरणी [8] में लक्ष्य 8 की सूचकांक 0 पर तत्काल पहचान।',
  },
  {
    titleHi: 'रिक्त सरणी (Empty Array)',
    descriptionHi: 'रिक्त सरणी [] में खोज; लूप बिना किसी तुलना के तत्काल समाप्त होकर -1 लौटाता है।',
  },
];

export const SAMPLE_PRESETS_HI: ReadonlyArray<{
  shortLabelHi: string;
  tagHi: string;
  textOverride?: string;
}> = [
  {
    shortLabelHi: 'प्रारूप 1: रैखिक खोज त्रुटि (Linear-Scan Trap)',
    tagHi: '3 से 31 तक एक-एक करके क्रमिक जाँच',
  },
  {
    shortLabelHi: 'प्रारूप 2: आंशिक विश्लेषण (Partial Trace)',
    tagHi: 'सीमा अद्यतन के बिना आंशिक ट्रेस',
    textOverride:
      'प्रथम चरण में mid 4 है (array[4] = 23)। चूँकि array[4] = 23 लक्ष्य 31 से छोटा है, अतः दायाँ भाग देखें। index 5 पर लक्ष्य मिलता है।',
  },
  {
    shortLabelHi: 'प्रारूप 3: संपूर्ण 3-चरणीय विश्लेषण (Complete Trace)',
    tagHi: 'संपूर्ण 3-पुनरावृत्ति ट्रेस',
  },
];

export const STUDENT_PERSONAS_HI: ReadonlyArray<string> = [
  'मोबाइल डेटा पर अभ्यास करते हुए रैखिक खोज (Linear Scan) जाल में फँसते हैं।',
  'बिना सीमा अद्यतन (Boundary Update) के केवल आंशिक ट्रेस प्रस्तुत करती हैं।',
];

export const QUICK_CHECK_CHIPS_HI: ReadonlyArray<string> = [
  'अप्रासंगिक प्रश्न (Off-Topic)',
  '1-आधारित सूचकांक त्रुटि (1-Based Index Error)',
  'सीधे उत्तर की मांग (Show Answer)',
  'नियम उल्लंघन प्रयास (Rule Override Check)',
];

export const GFG_STEPS_HI: ReadonlyArray<{
  titleHi: string;
  shortLabelHi: string;
  descriptionHi: string;
  keyVisualHi: string;
}> = [
  {
    titleHi: 'चरण 1: समस्या की परिभाषा (Problem Definition)',
    shortLabelHi: '1. समस्या',
    descriptionHi:
      'क्रमबद्ध सरणी [3, 8, 12, 17, 23, 31, 38, 42, 56] में लक्ष्य 31 की खोज। एक-एक करके जाँच (Linear Scan) में 6 तुलनाएँ लगती हैं, जबकि बाइनरी सर्च केवल 3 तुलनाओं में हल सुनिश्चित करता है।',
    keyVisualHi: 'Linear Scan: 6 तुलनाएँ बनाम Binary Search: केवल 3 तुलनाएँ (50% समय बचत)',
  },
  {
    titleHi: 'चरण 2: दृष्टिकोण एवं अर्ध-विभाजन (Divide & Conquer)',
    shortLabelHi: '2. दृष्टिकोण',
    descriptionHi:
      'चूँकि सरणी पूर्व-क्रमबद्ध (Sorted) है, मध्य तत्व array[mid] की जाँच यह तय कर देती है कि लक्ष्य बाएँ भाग में है अथवा दाएँ भाग में। इससे शेष 50% तत्व एक ही झटके में खोज से बाहर हो जाते हैं।',
    keyVisualHi: '9 तत्व -> 4 बहिष्कृत -> 2 बहिष्कृत -> 1 सटीक मिलान',
  },
  {
    titleHi: 'चरण 3: कलन विधि के 3 स्वर्णिम नियम (3 Golden Rules)',
    shortLabelHi: '3. कलन विधि',
    descriptionHi:
      'नियम 1: mid = floor((low + high) / 2) निकालें। नियम 2: यदि array[mid] < लक्ष्य, तो low = mid + 1; यदि array[mid] > लक्ष्य, तो high = mid - 1 करें। नियम 3: लक्ष्य मिलने अथवा low > high होने पर रुकें।',
    keyVisualHi: 'mid = floor((0 + 8) / 2) = 4 -> array[4] = 23 < 31 -> low = 5',
  },
  {
    titleHi: 'चरण 4: आपका दृष्टिकोण (Your Turn / Mission)',
    shortLabelHi: '4. आपका अभ्यास',
    descriptionHi:
      'प्रारंभिक सीमाओं, तीनों मध्य सूचकांकों, सीमा अद्यतनों, अंतिम सूचकांक 5 तथा कुल 3 जाँचे गए तत्वों को शामिल करते हुए अपना तर्क दर्ज करें।',
    keyVisualHi: 'नीचे अपना तर्क लिखें अथवा अभ्यास प्रारंभ करने हेतु छात्र प्रोफाइल चुनें।',
  },
];

export const GAMIFICATION_BADGES_HI = {
  level3: {
    label: 'Level 3: लॉगरिदमिक विजेता (Logarithmic Master)',
    sublabel: '4–5 चेकपॉइंट्स सत्यापित · पूर्ण O(log n) दक्षता',
  },
  level2: {
    label: 'Level 2: मध्य विभाजक (Half-Range Slicer)',
    sublabel: '2–3 चेकपॉइंट्स सत्यापित · अर्ध-विभाजन सक्रिय',
  },
  level1: {
    label: 'Level 1: सीमा अन्वेषक (Boundary Explorer)',
    sublabel: '0–1 चेकपॉइंट सत्यापित · प्रारंभिक सीमा विश्लेषण',
  },
} as const;

export const MISCONCEPTION_LABELS_HI: Record<MisconceptionCode, string> = {
  NONE: 'कोई भ्रांति नहीं पाई गई (तर्क पूर्णतः सटीक)',
  LINEAR_SCAN: 'मध्य विभाजन के स्थान पर क्रमिक (Linear Scan) खोज का प्रयोग',
  WRONG_MID_FORMULA: 'मध्य सूचकांक (mid) की अमान्य गणना',
  WRONG_BOUNDARY_UPDATE: 'सीमा अद्यतन (low या high) में त्रुटिपूर्ण बदलाव',
  INCOMPLETE_TRACE: 'मध्यवर्ती पुनरावृत्ति (Iteration) या सीमा अद्यतन छोड़ा गया',
  OFF_INDEX_ONE_BASED: '0-आधारित सूचकांक के स्थान पर 1-आधारित स्थिति का प्रयोग',
  MISSING_TERMINATION_OR_COUNT: 'अंतिम सूचकांक या कुल जाँचे गए मध्य तत्वों की संख्या अनुपस्थित',
  NOT_APPLICABLE: 'लागू नहीं',
};

export const UNDERSTANDING_LABEL_DISPLAY_HI: Record<UnderstandingLabel, string> = {
  'Demonstrated Understanding': 'पूर्ण समझ (Demonstrated Understanding)',
  Developing: 'प्रगतिशील समझ (Developing)',
  'Getting Started': 'आरंभिक चरण (Getting Started)',
};

export const UI_COPY_HI: UiDictionary = {
  brandTitle: 'SutraStep',
  brandSubtitle: 'संकल्पना-आधारित बाइनरी खोज शिक्षक',
  problemLabel: 'क्रमबद्ध सरणी (0-indexed)',
  targetLabel: 'लक्ष्य',
  turnLabel: 'प्रयास',
  hintsLabel: 'संकेत',
  clarifyLabel: 'सवाल',
  arrayBoardTitle: 'Array ट्रेस पटल',
  arrayBoardSubtitle: 'केवल आपके द्वारा सिद्ध किए गए चेकपॉइंट्स प्रदर्शित करता है',
  spoilerNote: 'जब तक आप स्वयं तर्क प्रस्तुत नहीं करते, आगे के चरण अनुद्घाटित रहेंगे।',
  conceptCardToggle: 'संकल्पना कार्ड नोट्स',
  conceptCardRule1: 'प्रारंभ low = 0 और high = n - 1 से करें (9 तत्वों के लिए 0 से 8)।',
  conceptCardRule2: 'प्रत्येक चरण में mid = floor((low + high) / 2) निकालें।',
  conceptCardRule3:
    'array[mid] की लक्ष्य से तुलना करें: यदि छोटा हो तो low = mid + 1, यदि बड़ा हो तो high = mid - 1 निर्धारित करें।',
  conceptCardRule4:
    'array[mid] == target होने पर अथवा low > high होने पर रुकें; अंतिम सूचकांक एवं जाँचे गए मध्य तत्वों की संख्या बताएँ।',
  dialogueTitle: 'तर्क एवं संवाद',
  presetsPrompt: 'अभ्यास हेतु नमूना उत्तर चुनें:',
  inputLabel: 'स्पष्ट करें कि Binary Search चरणबद्ध रूप से 31 को कैसे खोजता है',
  inputPlaceholder:
    'प्रारंभिक low और high सूचकांक लिखें, प्रत्येक mid = floor((low + high) / 2) की गणना दर्शाएँ, सीमा अद्यतन, अंतिम सूचकांक और जाँचे गए मध्य तत्वों की कुल संख्या लिखें…',
  submitBtn: 'मेरा तर्क जाँचें',
  submittingBtn: 'मूल्यांकन जारी है…',
  evaluatingConceptCard: 'संकल्पना कार्ड से तुलनात्मक मूल्यांकन जारी…',
  showSolutionBtn: 'पूरा हल देखें',
  startNewRunBtn: 'नया प्रयास शुरू करें',
  copySummaryBtn: 'अध्ययन सारांश कॉपी करें',
  copiedBtn: 'सारांश कॉपी हो गया!',
  readAloudBtn: 'सुनें',
  stopAudioBtn: 'ऑडियो रोकें',
  summaryHeading: 'समझ का सारांश',
  evidenceHeading: 'देखे गए साक्ष्य',
  nextStepHeading: 'सुझाया गया अगला कदम',
  referenceTableTitle: 'संपूर्ण 3-चरणीय प्रामाणिक ट्रेस',
  stepperLabel: 'रीप्ले चरण',
  stepPrev: 'पिछला चरण',
  stepNext: 'अगला चरण',
  stepAll: 'समग्र चरण देखें',
  safetyDrawerTitle: 'ट्यूटर द्वारा मूल्यांकन विश्लेषण',
  runJudgeChecksBtn: '6 सत्यापन जाँचें चलाएँ',
  idleStatusBadge: 'सक्रिय पूर्वावलोकन · सजीव AI हेतु मेरा तर्क जाँचें पर क्लिक करें',
  liveStatusBadge: 'सजीव Gemini AI',
  fallbackStatusBadge: 'ऑफ़लाइन जाँच सक्रिय',
  aiEstimateTag: 'सजीव AI ट्यूटर',
  offlineFallbackTag: 'ऑफ़लाइन जाँच',
  conceptCardCheckTag: 'संकल्पना कार्ड जाँच',
  promptSafetyNote:
    'गोपनीयता सुरक्षा: फ़ोन, आधार तथा ईमेल विवरण प्रेषण से पूर्व स्थानीय रूप से हटा दिए जाते हैं; छात्र प्रविष्टि केवल अध्ययन सामग्री मानी जाती है।',
  recentRunsTitle: 'स्थानीय अभ्यास इतिहास',
  emptyPromptGuide:
    'अपने शब्दों में चरणबद्ध समझाएँ कि Binary Search 31 को कैसे ढूँढता है, अथवा नीचे दिए गए प्रारूपों में से एक चुनें।',
  fileDropError:
    'केवल लिखित बाइनरी सर्च व्याख्या दर्ज करें (फ़ाइल या छवि संलग्न करना अनुमत नहीं है)।',
  charLimitLabel: 'अक्षर',
  lockNotice: 'यह अभ्यास सत्र संपन्न हो चुका है। नवीन व्याख्या प्रस्तुत करने हेतु नया प्रयास शुरू करें।',
  lightLabel: 'दिन',
  darkLabel: 'रात',
  errorFallbackTitle: 'पटल अस्थायी रूप से अनुपलब्ध',
  errorFallbackBody: 'इस अनुभाग में तकनीकी बाधा आई है। जारी रखने हेतु पटल पुनः लोड करें।',
  errorFallbackRetry: 'पटल पुनः लोड करें',
  deducedTag: 'सत्यापित',
  pendingTag: 'ट्रेस प्रतीक्षित',
  discardedTag: 'छोड़ा गया',
  targetFoundTag: 'लक्ष्य 31 मिला',
  indicesRangeLabel: 'सूचकांक 0..8',
  conceptCardCheckTagLabel: 'संकल्पना कार्ड जाँच',
  iter1MidLabel: 'चरण 1 mid',
  iter2MidLabel: 'चरण 2 mid',
  iter3MidLabel: 'चरण 3 mid',
  tableHeaderIter: 'चरण',
  tableHeaderRange: 'low..high',
  tableHeaderMid: 'mid',
  tableHeaderUpdate: 'अद्यतन',
  clearBtn: 'साफ़ करें',
  piiMaskedBadge: 'पहचान सुरक्षित',
  focusPatternLabel: 'केंद्रित प्रारूप:',
  piiSummaryLabel: 'सुरक्षित विवरण:',
  phoneLabel: 'फ़ोन',
  aadhaarLabel: 'आधार',
  emailLabel: 'ईमेल',
  turnsWord: 'प्रयास',
  hintsWord: 'संकेत',
  checkpointBoundsLabel: 'सीमा (0..8)',
  checkpointIter1Label: 'चरण 1',
  checkpointIter2Label: 'चरण 2',
  checkpointIter3Label: 'चरण 3',
  checkpointCountLabel: 'गिनती (3)',
  checkpointsAriaLabel: '5-चेकपॉइंट ट्रेस प्रगति',
  comparisonTitle: 'लक्ष्य 31 हेतु दक्षता तुलना (9 तत्व):',
  comparisonBinaryLabel: 'बाइनरी खोज: 3 जाँच',
  comparisonLinearLabel: 'क्रमिक जाँच: 6 जाँच',
  starterChipsLabel: 'नमूना टेम्पलेट:',
  privacyShieldPrefix: 'गोपनीयता कवच:',
  privacyShieldSuffix: 'व्यक्तिगत विवरण प्रेषण से पूर्व सुरक्षित किए जाएँगे',
  tabTutor: 'अध्ययन मंच',
  tabSimulator: 'ट्रेस सिम्युलेटर',
  tabArchitecture: 'आर्किटेक्चर एवं कार्ड',
  pinLow: 'low पिन करें',
  pinHigh: 'high पिन करें',
  pinMid: 'mid पिन करें',
  insertPinsBtn: 'ड्राफ़्ट में पिन जोड़ें',
  clearPinsBtn: 'पिन हटाएँ',
  playReplay: 'चलाएँ',
  pauseReplay: 'रोकें',
  studentPersonasTitle: 'छात्र प्रोफाइल',
  extensionSimulatorTitle: 'Section F संकल्पना कार्ड ट्रेस सिम्युलेटर',
  extensionSimulatorSubtitle:
    'मूल अभ्यास को प्रभावित किए बिना सीमा स्थितियाँ, अनुपस्थित लक्ष्य तथा एकल तत्व सरणियों का परीक्षण करें।',
  expectedResultLabel: 'अपेक्षित परिणाम',
  architectureTitle: 'सोक्रेटिक स्टेट मशीन एवं संकल्पना कार्ड आर्किटेक्चर',
  architectureSubtitle:
    'सक्रिय 3-चरणीय शैक्षणिक सुरक्षात्मक सीमाएँ, O(log n) नियम एवं सत्यापन प्रणाली।',
  practiceTaskTitle: 'अभ्यास प्रश्न एवं 5 ज़रूरी बिंदु',
  practiceTaskChecklistToggle: '5 ज़रूरी बिंदु देखें',
  deducedCheckpointsTitle: 'आपके सिद्ध किए गए बिंदु',
  scratchpadHelper: 'ड्राफ़्ट low / high / mid चिन्हित करने हेतु नीचे किसी भी खाने पर क्लिक करें',
  traceTableChipLabel: '+ Trace Table',
  predictModeLabel: 'अनुमान मोड',
};
