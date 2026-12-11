-- Seed the default clinic content (site settings, consultation services and FAQs).
--> statement-breakpoint
INSERT INTO "site_settings" ("key", "value") VALUES
  ('hospitalName', 'A.Tech Hospital'),
  ('doctorName', 'Dr. Akshay Chavan'),
  ('qualification', 'MBBS'),
  ('specialization', 'Dermatologist'),
  ('phone', '8591326244'),
  ('email', 'ac2810810@gmail.com'),
  ('doctorBio', 'Dr. Akshay Chavan is an MBBS qualified Dermatologist at A.Tech Hospital dedicated to clear, evidence-informed dermatology consultations and approachable patient education across skin, hair, and scalp concerns.'),
  ('carePhilosophy', 'Every skin concern deserves unhurried listening, transparent explanation of everyday skincare habits, and thoughtful medical evaluation tailored to the individual patient.'),
  ('clinicAddress', 'Mumbra'),
  ('clinicTimings', '{"workingDays":[1,2,3,4,5,6],"slots":["10:00 AM","10:30 AM","11:00 AM","11:30 AM","12:00 PM","12:30 PM","05:00 PM","05:30 PM","06:00 PM","06:30 PM","07:00 PM","07:30 PM"],"displayHours":"Mon – Sat · 10:00 AM – 01:00 PM & 05:00 PM – 08:00 PM"}'),
  ('doctorPhoto', '/assets/aistudio/Confident_Doctor_in_a_Modern_Clinic_10fe7aed.png')
ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
INSERT INTO "services" ("slug", "title", "description", "illustration_key", "active", "sort_order") VALUES
  ('acne-pimple-care', 'Acne and Pimple Care', 'Consultation for breakouts, blackheads, whiteheads, and acne-prone skin routines tailored to your skin type.', 'acne', 1, 1),
  ('skin-allergy-consultation', 'Skin Allergy Consultation', 'Evaluation of itching, hives, contact reactions, and seasonal flare-ups to identify triggers and soothing care.', 'allergy', 1, 2),
  ('eczema-dermatitis', 'Eczema and Dermatitis', 'Supportive dermatology guidance for dry, inflamed, or recurring irritated patches and barrier recovery.', 'eczema', 1, 3),
  ('hair-scalp-concerns', 'Hair and Scalp Concerns', 'Personalized assessment for hair shedding, thinning concerns, and overall scalp comfort and hygiene.', 'hair', 1, 4),
  ('dandruff-care', 'Dandruff Care', 'Consultation for flaky, oily, or itchy scalp conditions with gentle, structured scalp-care guidance.', 'dandruff', 1, 5),
  ('pigmentation-concerns', 'Pigmentation Concerns', 'Clinical discussion of uneven skin tone, sun-induced spots, and melasma-related discoloration with sun-protection guidance.', 'pigmentation', 1, 6),
  ('general-skin-health', 'General Skin-Health Consultation', 'Comprehensive skin check-up, daily cleansing and sunscreen selection, and preventive dermatology guidance.', 'general', 1, 7),
  ('dry-sensitive-skin', 'Dry and Sensitive Skin', 'Gentle barrier-care strategies for easily irritated, reactive, or dehydrated skin across changing weather.', 'sensitive', 1, 8),
  ('skin-infection-consultation', 'Skin Infection Consultation', 'Medical assessment of localized fungal, bacterial, or viral skin concerns for timely clinical evaluation.', 'infection', 1, 9),
  ('general-dermatology-advice', 'General Dermatology Advice', 'Clear answers for everyday skin, nail, and hair questions, routine reviews, and follow-up consultation guidance.', 'advice', 1, 10)
ON CONFLICT ("slug") DO NOTHING;
--> statement-breakpoint
INSERT INTO "faqs" ("question", "answer", "sort_order") VALUES
  ('Do I need to create an account to book an appointment?', 'No. Visitors can book a dermatology consultation directly online without creating an account or logging in. You will receive an appointment reference number immediately after booking.', 1),
  ('How do I check, reschedule, or cancel my appointment?', 'Use the "Manage Booking" tab inside the Online Appointment Booking section by entering your Appointment Reference Number and the mobile number used during booking.', 2),
  ('Can the AI Health Assistant diagnose my skin condition or prescribe medicines?', 'No. A.Tech AI Health Assistant provides general skin-health education and website guidance in English and Hindi, but it is not a doctor and cannot diagnose conditions or prescribe medications. Please consult Dr. Akshay Chavan for personal medical evaluation.', 3),
  ('What consultation categories are available with Dr. Akshay Chavan?', 'Dr. Akshay Chavan (MBBS, Dermatologist) offers consultations covering acne and pimple care, skin allergies, eczema and dermatitis, hair and scalp concerns, dandruff, pigmentation, dry and sensitive skin, skin infections, and general skin-health advice.', 4);
