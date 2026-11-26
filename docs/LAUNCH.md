# چک‌لیست لانچ و تحویل — nezarat.shomal.ac.ir

## پیش از دپلوی
- [ ] `/etc/nezarat/nezarat.env` کامل: `DATABASE_URL`، `SESSION_SECRET` (≥ ۳۲ کاراکتر)، `NODE_ENV=production`، `COOKIE_SECURE=true`
- [ ] `SMS_PROVIDER` روی ارائه‌دهندهٔ واقعی (در production حالت `mock` اجازه داده نمی‌شود) + کلید و الگوی OTP
- [ ] `SMTP_*` برای ایمیل‌های اطلاع‌رسانی و `SMS_WEBHOOK_TOKEN`
- [ ] `TENANT_HOSTNAME=nezarat.shomal.ac.ir`
- [ ] SSL فعال و ریدایرکت HTTP → HTTPS

## دپلوی
```bash
cd /opt/nezarat && sudo git pull && sudo deploy/deploy.sh
```
اولین بار: `seed-base.js` و سپس `seed-admin.js` (بخش ۶ فایل DEPLOY.md).

## تست دود (Smoke test) پس از دپلوی
1. `curl -s https://nezarat.shomal.ac.ir/api/health` → `{"status":"ok"}`
2. ورود متقاضی با پیامک: درخواست کد، دریافت پیامک، ورود خودکار با ۶ رقم
3. تکمیل پرونده (هویتی، تحصیلی، خانوادگی) و افزودن یک مورد رزومه
4. مدیر دانشگاه: ساخت دانشکده/گروه، ساخت فراخوان، مدارک الزامی و معیارها، انتشار
5. متقاضی: ثبت درخواست، بارگذاری مدرک (PDF/JPG/PNG)، ارسال
6. مدیر: بررسی اولیه → ارجاع؛ رئیس کمیته: تخصیص داور با مهلت
7. داور: پیش‌نویس و ارسال نهایی ارزیابی؛ رئیس کمیته: ثبت امتیاز نهایی
8. مدیر: تصمیم نهایی، خروجی Excel/PDF/CSV، مشاهدهٔ رویدادنگار
9. نمایش در موبایل (منوی کشویی) و دسکتاپ

## پس از لانچ
- `journalctl -u shomal-nezarat -f` و `journalctl -u shomal-nezarat-worker -f`
- بکاپ روزانهٔ PostgreSQL و پوشهٔ `/var/lib/nezarat/uploads`
