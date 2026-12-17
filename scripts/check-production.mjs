const required=['NUXT_PUBLIC_FIREBASE_API_KEY','NUXT_PUBLIC_FIREBASE_AUTH_DOMAIN','NUXT_PUBLIC_FIREBASE_PROJECT_ID','NUXT_PUBLIC_FIREBASE_APP_ID','NUXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY'];
const missing=required.filter(k=>!process.env[k]);if(missing.length){console.error('Production configuration missing: '+missing.join(', '));process.exit(1)}
console.log('Configuration present. This does not verify deployed rules, guard response or provider availability. Complete RELEASE-CHECKLIST.md before launch.');
