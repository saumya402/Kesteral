export const AUTOMATION_CHECKS=[
  ['contact_form','Enquiries','Contact form present',3,/<form\b[\s\S]{0,3000}(contact|enquir|message)/i,'Digital enquiry capture'],
  ['phone_email','Enquiries','Phone or email contact',1,/(mailto:|tel:)/i,'Centralised enquiry routing'],
  ['live_chat','Enquiries','Live chat widget',2,/(intercom|tawk\.to|crisp\.chat|zendesk|freshchat)/i,'Live chat and assisted support'],
  ['chatbot','Enquiries','Chatbot widget',3,/(chatbot|botpress|dialogflow)/i,'Website chatbot with human handoff'],
  ['booking','Booking','Booking or appointment flow',3,/(calendly|acuityscheduling|book(ing|\s+a\s+demo)|appointment|schedule\s+a)/i,'Online booking and reminders'],
  ['whatsapp','Messaging','WhatsApp contact',2,/(wa\.me|api\.whatsapp\.com|whatsapp)/i,'WhatsApp enquiry automation'],
  ['click_call','Messaging','Click-to-call link',1,/href=["']tel:/i,'Call tracking and follow-up'],
  ['social_dm','Messaging','Social messaging link',1,/(m\.me\/|instagram\.com|linkedin\.com)/i,'Social enquiry routing'],
  ['online_payment','Payments','Online payment or checkout',3,/(razorpay|stripe|payu|checkout|pay[-_ ]?fees|payment)/i,'Online payments and reconciliation'],
  ['faq','Support','FAQ or help centre',2,/(faq|frequently asked|help[-_ ]?center|knowledge[-_ ]?base)/i,'Self-service knowledge base'],
  ['support_contact','Support','Support contact',1,/(support@|customer\s+(care|support)|helpdesk)/i,'Support request routing'],
  ['hours','Support','Service hours listed',1,/(opening hours|business hours|mon(day)?\s*[-–]|24\/7)/i,'After-hours response automation'],
  ['portal','Self-service','Customer or student portal',3,/(student|customer|client)[-_ ]?(login|portal)|portal\/|login\//i,'Customer self-service portal'],
  ['tracking','Self-service','Status tracking',2,/(track (your|order|application)|order status|application status)/i,'Automated status updates'],
  ['downloads','Self-service','Downloads area',1,/(downloads?|brochures?|resources?)[/"']/i,'Document self-service'],
  ['blog','Content','Blog or resources',1,/(\/blog|\/resources|insights|articles)/i,'Automated content follow-up'],
  ['multilingual','Content','Language alternatives',1,/(hreflang=|goog-te-combo|language selector)/i,'Multilingual customer journeys'],
  ['newsletter','Content','Newsletter signup',1,/(<form|email)[\s\S]{0,500}(newsletter|subscribe)|(newsletter|subscribe)[\s\S]{0,500}(<form|email)/i,'Newsletter nurture automation'],
  ['viewport','Basics','Mobile viewport configured',2,/<meta[^>]+name=["']viewport["']/i,'Mobile experience review'],
  ['https','Basics','HTTPS website',3,null,'HTTPS migration'],
  ['metadata','Basics','Page title and description',2,/<title[^>]*>[^<]+<\/title>[\s\S]*<meta[^>]+name=["']description["']/i,'Search metadata improvement']
].map(([id,area,label,weight,signal,opportunity])=>({id,area,label,weight,signal,opportunity}));

export const TECH_SIGNATURES=[
 ['WordPress','CMS',/wp-content|wordpress/i],['Shopify','Commerce',/cdn\.shopify|shopify\.com/i],['Wix','CMS',/wixstatic|wix\.com/i],['Webflow','CMS',/webflow/i],['Google Analytics','Analytics',/google-analytics|gtag\(/i],['Google Tag Manager','Analytics',/googletagmanager/i],['Meta Pixel','Analytics',/connect\.facebook\.net.*fbevents/i],['Razorpay','Payments',/razorpay/i],['Stripe','Payments',/js\.stripe\.com/i],['PayU','Payments',/payu\.in|payumoney/i],['Intercom','Support',/intercom/i],['Tawk','Support',/tawk\.to/i],['Zendesk','Support',/zendesk/i],['Freshchat','Support',/freshchat/i],['HubSpot','CRM',/hubspot|hs-scripts/i],['Zoho','CRM',/zoho/i]
].map(([name,category,signal])=>({name,category,signal}));

export const MATURITY_FORMULA='Per area: found check weights ÷ checked check weights × 100. Overall: unweighted average of area scores. Checks that could not be evaluated are ignored.';
