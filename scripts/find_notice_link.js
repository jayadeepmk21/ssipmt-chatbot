
import axios from 'axios';
import * as cheerio from 'cheerio';
import { getRandomUserAgent } from '../src/utils/downloadHelper.js';

const URLS = [
    'https://ssipmt.edu.in',
    'https://www.ssipmt.com',
    'https://ssipmt.edu.in/notice-board',
    'https://ssipmt.edu.in/notice_board.php'
];

async function scan() {
    console.log("SEARCHING FOR NOTICE LINKS...");

    for (const url of URLS) {
        try {
            console.log(`\nScanning: ${url}`);
            const { data } = await axios.get(url, {
                headers: { 'User-Agent': getRandomUserAgent() },
                timeout: 10000,
                validateStatus: () => true // Accept all codes to check redirections
            });

            const $ = cheerio.load(data);
            const noticeLinks = [];

            $('a').each((_, el) => {
                const text = $(el).text().toLowerCase();
                const href = $(el).attr('href');
                if (href && (text.includes('notice') || text.includes('announcement'))) {
                    noticeLinks.push({ text: $(el).text().trim(), link: href });
                }
            });

            if (noticeLinks.length > 0) {
                console.log(`✅ FOUND ${noticeLinks.length} LINKS in ${url}:`);
                noticeLinks.forEach(l => console.log(`   - [${l.text}]: ${l.link}`));
            } else {
                console.log("   ❌ No obvious notice links found.");
            }

        } catch (e) {
            console.log(`   Detailed Error: ${e.message}`);
        }
    }
}

scan();
