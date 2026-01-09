
'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useAuth, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight } from 'lucide-react';
import { Logo } from '@/components/logo';

export default function SignupPage() {
  const bgImage = PlaceHolderImages.find(
    (img) => img.id === 'login-background'
  );
  const router = useRouter();
  
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center px-4 py-8 md:px-0">
      {bgImage && (
        <Image
          src={bgImage.imageUrl}
          alt={bgImage.description}
          fill
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          data-ai-hint={bgImage.imageHint}
        />
      )}
      <div className="absolute inset-0 -z-10 bg-black/60" />
      <div className="absolute top-4 right-4 z-10">
        <Link href="/" className="text-white hover:text-primary transition-colors flex items-center gap-2">
          <ArrowRight className="h-5 w-5" />
          <span>العودة</span>
        </Link>
      </div>
      <Card className="mx-auto max-w-sm bg-card/90 backdrop-blur-sm border-border">
        <CardHeader className="text-center">
            <div className="flex justify-center">
                <Logo />
            </div>
          <CardTitle className="text-2xl mt-4">تسجيل المسافرين متوقف</CardTitle>
          <CardDescription>
             لتحسين تجربة الدخول، تم توحيد بوابة الدخول. يرجى استخدام رقم الهاتف.
          </CardDescription>
        </CardHeader>
        <CardContent>
            <Button variant="default" className="w-full" onClick={() => router.push('/login')}>
                الذهاب إلى بوابة الدخول الموحدة
            </Button>
          <div className="mt-4 text-center text-sm">
            هل أنت ناقل؟{' '}
            <Link href="/login" className="underline">
              سجل دخولك من هنا
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
