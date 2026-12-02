import PageLayout from '@/app/components/PageLayout'
import { pageAlternates, pageOpenGraph } from '@/lib/seo'
import { localizePath } from '@/lib/locale'
import { getLocale } from '@/lib/locale-server'

export const revalidate = 3600

export async function generateMetadata() {
  const locale = await getLocale()
  const title = locale === 'ar' ? 'سياسة الخصوصية' : 'Privacy policy'
  const description =
    locale === 'ar'
      ? 'كيف تجمع M&M Marketing بياناتك الشخصية وتستخدمها وتحميها.'
      : 'How M&M Marketing collects, uses and protects your personal data.'
  return {
    title,
    description,
    // Placeholder text: keep it out of search results until the final policy is approved.
    robots: { index: false, follow: true },
    openGraph: await pageOpenGraph('/privacy-policy', { title, description }),
    alternates: await pageAlternates('/privacy-policy'),
  }
}

const COPY = {
  en: {
    eyebrow: 'Legal',
    title: 'Privacy policy',
    updated: 'Last updated: December 2026',
    intro:
      'This page explains how M&M Marketing ("we", "us") handles personal data collected through mnmagency.com. A fuller version of this policy is being finalised and will replace this page.',
    sections: [
      ['Who we are', 'M&M Marketing is a marketing agency based at Tornado Tower, West Bay, Doha, Qatar.'],
      ['What we collect', 'When you submit a form on this site we receive the details you enter: name, email address, phone number, company name, the service you are interested in, and your message. We also collect basic usage data (pages visited, device and browser type, approximate location) through cookies and similar technologies.'],
      ['How we use it', 'We use your details to reply to your enquiry, provide the services you ask about, send the SEO audit report you request, and improve our website and marketing. We do not sell your personal data.'],
      ['Analytics and advertising', 'We may use analytics and advertising tools such as Google Analytics and advertising pixels to measure traffic and the performance of our campaigns. These tools may set cookies in your browser. You can block or delete cookies in your browser settings.'],
      ['Sharing', 'We share data only with service providers that help us run the site, send email and measure performance, or where the law requires it.'],
      ['Retention and your rights', 'We keep your data only as long as needed for the purposes above. You can ask us to access, correct or delete your personal data by contacting us.'],
    ],
    contactLead: 'Questions about this policy? ',
    contactLink: 'Contact us',
  },
  ar: {
    eyebrow: 'قانوني',
    title: 'سياسة الخصوصية',
    updated: 'آخر تحديث: ديسمبر 2026',
    intro:
      'توضح هذه الصفحة كيف تتعامل M&M Marketing («نحن») مع البيانات الشخصية التي تُجمع عبر موقع mnmagency.com. نعمل على إعداد نسخة أكمل من هذه السياسة وستحل محل هذه الصفحة.',
    sections: [
      ['من نحن', 'M&M Marketing وكالة تسويق مقرها برج تورنادو، الخليج الغربي، الدوحة، قطر.'],
      ['ما الذي نجمعه', 'عند إرسال نموذج على الموقع نستلم البيانات التي تدخلها: الاسم والبريد الإلكتروني ورقم الهاتف واسم الشركة والخدمة التي تهمك ورسالتك. كما نجمع بيانات استخدام أساسية (الصفحات المزارة ونوع الجهاز والمتصفح والموقع التقريبي) عبر ملفات تعريف الارتباط وتقنيات مشابهة.'],
      ['كيف نستخدمها', 'نستخدم بياناتك للرد على استفسارك وتقديم الخدمات التي تسأل عنها وإرسال تقرير تدقيق SEO الذي تطلبه وتحسين موقعنا وتسويقنا. نحن لا نبيع بياناتك الشخصية.'],
      ['التحليلات والإعلانات', 'قد نستخدم أدوات تحليلات وإعلانات مثل Google Analytics وبكسلات الإعلانات لقياس الزيارات وأداء حملاتنا. قد تضع هذه الأدوات ملفات تعريف ارتباط في متصفحك، ويمكنك حظرها أو حذفها من إعدادات المتصفح.'],
      ['المشاركة', 'لا نشارك البيانات إلا مع مزودي الخدمات الذين يساعدوننا في تشغيل الموقع وإرسال البريد الإلكتروني وقياس الأداء، أو عندما يتطلب القانون ذلك.'],
      ['الاحتفاظ بالبيانات وحقوقك', 'نحتفظ ببياناتك للمدة اللازمة للأغراض المذكورة أعلاه فقط. يمكنك طلب الاطلاع على بياناتك الشخصية أو تصحيحها أو حذفها عبر التواصل معنا.'],
    ],
    contactLead: 'لديك سؤال عن هذه السياسة؟ ',
    contactLink: 'تواصل معنا',
  },
} as const

export default async function PrivacyPolicyPage() {
  const locale = await getLocale()
  const c = COPY[locale === 'ar' ? 'ar' : 'en']

  return (
    <PageLayout>
      <article className="max-w-3xl mx-auto px-6 pt-40 pb-24">
        <p className="text-[#DFBA67] uppercase tracking-widest mb-4">{c.eyebrow}</p>
        <h1 className="text-4xl md:text-6xl font-bold mb-4 text-white">{c.title}</h1>
        <p className="text-sm text-[#8A95A5] mb-8">{c.updated}</p>
        <p className="text-lg text-[#D6D8E0] leading-relaxed mb-10">{c.intro}</p>

        {c.sections.map(([heading, body]) => (
          <section key={heading} className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-3">{heading}</h2>
            <p className="text-lg text-[#D6D8E0] leading-relaxed">{body}</p>
          </section>
        ))}

        <p className="text-lg text-[#D6D8E0] mt-12">
          {c.contactLead}
          <a href={localizePath('/contact', locale)} className="text-[#DFBA67] underline underline-offset-2">
            {c.contactLink}
          </a>
          .
        </p>
      </article>
    </PageLayout>
  )
}
