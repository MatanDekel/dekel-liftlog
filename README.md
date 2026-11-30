# LiftLog — יומן אימונים

בונים אימון (תבניות), רושמים סטים / חזרות / משקל לכל תרגיל לפי שריר, ורואים התקדמות בגרפים.
השראה: Strong ו-Hevy — עמודת "קודם" מהאימון הקודם, טיימר מנוחה, שיאים אישיים, 1RM משוער, סטים לפי שריר.

## הרצה
```bash
npm install
npm run dev
```
בלי משתני Firebase האתר רץ ב"מצב הדגמה" (הנתונים בדפדפן בלבד).

## Firebase + Vercel
1. יוצרים פרויקט Firebase → Authentication → מפעילים Google.
2. Firestore → מדביקים את `firestore.rules`.
3. ב-Vercel מגדירים את המשתנים מ-`.env.example` (`VITE_FIREBASE_*`).
4. מוסיפים את דומיין ה-Vercel ל-Firebase Auth → Authorized domains.
5. התחברות באייפון (Safari חוסם אחסון של צד שלישי): `vercel.json` מפנה את `/__/auth/*` ו-`/__/firebase/*` ל-`<project>.firebaseapp.com`,
   `VITE_FIREBASE_AUTH_DOMAIN` = דומיין ה-Vercel, וב-Google Cloud → Credentials → OAuth client מוסיפים
   origin `https://<domain>` ו-redirect URI `https://<domain>/__/auth/handler`.

## מבנה נתונים
```
users/{uid}                     { displayName, email, photoURL, familyId }
families/{familyId}             { name, ownerUid, memberUids[] }
families/{familyId}/routines    תבניות אימון (משותפות למשפחה)
families/{familyId}/exercises   תרגילים מותאמים (משותפים)
families/{familyId}/workouts    אימונים (כל אחד רואה את שלו לפי uid)
invites/{token}                 הזמנה לבן משפחה, 7 ימים, חד-פעמית
```
