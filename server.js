// প্রয়োজনীয় লাইব্রেরিগুলো import করা হচ্ছে
const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');

// Express অ্যাপ এবং পোর্ট নম্বর নির্ধারণ
const app = express();
// হোস্টিং প্ল্যাটফর্মের জন্য পোর্ট ডায়নামিকভাবে সেট করা হয়েছে
const port = process.env.PORT || 3000;

// Middleware সেটআপ
app.use(cors()); // এটি ফ্রন্টএন্ড থেকে আসা রিকোয়েস্টকে অনুমতি দেবে
app.use(express.json()); // এটি JSON ফরম্যাটে আসা ডেটা পড়তে সাহায্য করবে

// API এন্ডপয়েন্ট তৈরি করা
app.post('/api/get-facebook-cookies', async (req, res) => {
    // ফ্রন্টএন্ড থেকে পাঠানো ইমেইল এবং পাসওয়ার্ড গ্রহণ
    const { email, password } = req.body;

    // ইমেইল বা পাসওয়ার্ড না থাকলে এরর মেসেজ পাঠানো
    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email এবং Password অবশ্যই দিতে হবে।' });
    }

    let browser = null;
    try {
        // একটি স্বয়ংক্রিয় ব্রাউজার চালু করা (হোস্টিং এনভায়রনমেন্টের জন্য প্রয়োজনীয় আর্গুমেন্টসহ)
        browser = await puppeteer.launch({
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
            ],
        });
        const page = await browser.newPage();
        await page.goto('https://www.facebook.com/');

        // Facebook-এর লগইন ফিল্ডে ইমেইল ও পাসওয়ার্ড টাইপ করা
        await page.type('#email', email);
        await page.type('#pass', password);
        
        // লগইন বাটনে ক্লিক করা এবং পেজ লোড হওয়ার জন্য অপেক্ষা করা
        await page.click('[name="login"]');
        await page.waitForNavigation({ waitUntil: 'networkidle0' });

        // লগইন সফল হয়েছে কিনা তা পরীক্ষা করা
        const loginError = await page.$('#loginform_error');
        if (loginError) {
             throw new Error('লগইন ব্যর্থ হয়েছে। অনুগ্রহ করে ইমেইল ও পাসওয়ার্ড চেক করুন।');
        }

        // লগইন সফল হলে, কুকিজ সংগ্রহ করা
        const cookies = await page.cookies();
        
        // কুকিজ ফরম্যাট key=value; আকারে সেট করা হয়েছে
        const cookieString = cookies.map(c => `${c.name}=${c.value}`).join(';') + ';';

        // সফলভাবে কুকিজ ফ্রন্টএন্ডে পাঠানো
        res.json({ success: true, cookies: cookieString });

    } catch (error) {
        // কোনো সমস্যা হলে এরর মেসেজ পাঠানো
        res.status(500).json({ success: false, message: error.message });
    } finally {
        // সব কাজ শেষে ব্রাউজারটি বন্ধ করা
        if (browser) {
            await browser.close();
        }
    }
});

// সার্ভারটি চালু করা
app.listen(port, () => {
    console.log(`সার্ভারটি চালু হয়েছে এবং পোর্ট ${port} -এ চলছে`);
});
