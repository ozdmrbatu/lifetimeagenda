import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Korumak istediğimiz rotalar (tüm siteyi koruyoruz)
const isProtectedRoute = createRouteMatcher(['(.*)']);

export default clerkMiddleware(async (auth, req) => {
    // Giriş/Kayıt sayfaları hariç her yeri koru
    const { userId, redirectToSignIn } = await auth();

    // Public rotalar (logo, statik dosyalar vs hariç)
    if (!userId && isProtectedRoute(req)) {
        // Kullanıcı giriş yapmamışsa sign-in sayfasına yönlendirmiyor,
        // Clerk bunu otomatik hallediyor ama auth() korumasını tetiklemek gerekiyor.
        await auth.protect();
    }
});

export const config = {
    matcher: [
        // Next.js statik dosyaları hariç her şeyi yakala
        '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
        // Her zaman API rotalarını yakala
        '/(api|trpc)(.*)',
    ],
};
