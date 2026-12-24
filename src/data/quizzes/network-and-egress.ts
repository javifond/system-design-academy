import type { Quiz } from '../schemas';

export default {
  lesson: 'network-and-egress',
  q1: {
    prompt: `A recipe site runs on Amazon in one region with three zones. These are its flows in a month:

| Flow | Amount | What it costs |
| --- | --- | --- |
| Photos (\`.jpg\` files) from S3 through Amazon’s CDN to visitors | 300 TB | $0.05 a gigabyte to visitors; 90% of requests are hits |
| API answers in JSON, compressed with gzip, straight to the apps | 80 TB | $0.08 a gigabyte |
| Calls between services, to any copy at random | 150 TB, of which 100 TB cross a zone | $0.01 out and $0.01 in |
| Calls to partners through NAT | 5 TB | $0.045 a gigabyte |

Each option below takes about the same work. Which one lowers the bill most?`,
    options: [
      {
        id: 'A',
        text: 'Raise the hit ratio of the CDN from 90% to 99%, so that S3 sends 27 TB less each month.',
        correct: false,
        why: 'The 27 TB are real, but transfer from S3 to Amazon’s CDN costs nothing. Visitors still receive 300 TB, so the delivery line stays at $15,000. Only the read requests to S3 become fewer, at $0.0004 for 1,000. This is a good change for speed. It would pay if the photos came from a server that you run, or from another cloud.',
      },
      {
        id: 'B',
        text: 'Keep all calls between services inside their own zone, so that 100 TB no longer cross.',
        correct: false,
        why: '100,000 GB × $0.02 = $2,000 a month, which is the second-best result. It needs the caution that comes with it: if callers are spread unevenly, the copies in one zone receive more than their share. Another option saves more, and brings no such risk.',
      },
      {
        id: 'C',
        text: 'Compress the 300 TB of photos with Brotli at its highest level before they go into S3.',
        correct: false,
        why: 'The largest flow looks like the best target. But photos in this format are compressed already, and a second compression finds almost nothing to remove. The bytes stay the same. A smaller image size or a newer image format would help, and that is a different project, in which somebody has to look at the quality.',
      },
      {
        id: 'D',
        text: 'Drop the fields that no app reads, which make up 45% of the bytes that the API sends now.',
        correct: true,
        why: '45% of 80 TB is 36 TB, and 36,000 GB × $0.08 = $2,880 a month. The share is measured on what is really sent, after compression, so it goes straight to the bill. Answers also arrive sooner. Before removing a field, check in the logs which versions of the app are still in use, because an old one may read it.',
      },
    ],
  },
  q2: {
    prompt: `A company sells live train departures as an API to travel apps. The apps call it over the internet, through a load balancer. There is no CDN. The bill for November:

\`\`\`text
                               October      November
Requests, millions               2,000         2,050

Transfer to the internet        $3,200       $16,400
Load balancer                     $340        $1,660
Services on Kubernetes         $14,000       $13,700
Database                        $6,000        $6,000
Logs                            $2,460        $2,540
Total                          $26,000       $40,300
\`\`\`

What the team knows:

- Transfer to the internet costs $0.08 a gigabyte in both months.
- It was 1.3 TB on each day of October, and 6.8 TB on each day of November, from the 1st to the 30th.
- On the evening of 31 October, a new proxy replaced the old one between the load balancer and the services.
- On 11 November, a release added three fields to the departures answer.
- On 19 November, a large travel app became a customer.
- The services log the size of each answer before it leaves them: 98 KB on average in October, 101 KB in November.

How do you isolate the cause? Show the sums, and say how you rule out the other candidates. What do you do today, and how do you hear about it sooner next time?`,
    modelAnswer: `**Growth or not?** Requests rose by 2.5%, and the bill by 55%. Growth does not explain it.

**Which line?** The bill rose by $14,300. Transfer to the internet rose by $13,200, and the load balancer by $1,320, because it is also paid by the bytes that it handles. So I look for bytes.

**Price or use?** The price did not move. Divide by it:

| | October | November |
| --- | --- | --- |
| Transfer | $3,200 ÷ $0.08 = 40 TB | $16,400 ÷ $0.08 = 205 TB |
| For each request | 40 TB ÷ 2,000 million = 20 KB | 205 TB ÷ 2,050 million = 100 KB |

Each answer is five times as large on the wire. With the old size, 2,050 million requests would have cost $3,280. **About $13,100 of the line is new bytes, and not new customers.**

**What does the size inside the services say?** There an answer had 98 KB, and it left the building as 20 KB. Something made it five times smaller: compression. In November it has 101 KB inside and 100 KB outside. **Nothing is compressed any more.**

**Since when?** From 1 November, on every day alike. The new proxy went live the evening before. The old one compressed, and the new one does not, or it removes the \`Accept-Encoding\` header, so that the service believes that the apps cannot read compressed answers. The services line is a small extra sign: it fell by $300, which fits less processor work.

**The other candidates:**

- **The three fields of 11 November.** The answer grew from 98 to 101 KB, about 3%. And 6.8 TB a day were already flowing ten days before.
- **The new customer of 19 November.** Requests rose by only 2.5% in the whole month, and the daily transfer did not move on the 19th.
- **A robot or a loop.** It would show as more requests. The number is normal, and the size is not.

**One test proves it.** I ask for one answer with \`curl --compressed\` and look at the \`Content-Encoding\` header and the size: once through the proxy, and once directly at the service.

**Today.** The extra cost is about 5.5 TB × $80 = $440 a day, so I do not wait for a release train. I switch compression on in the proxy, with gzip at a middle level and only for text above about 1 KB. If that is not possible today, I go back to the old proxy. First I check that the proxy has processor time to spare at the peak. Then I look at the transfer of the next day: it should be near 1.3 TB.

**Next time.**

- Watch **bytes for each request** at the load balancer, with an alert at 1.5 times the normal value. It does not react to a busy day.
- Add a test to the pipeline that calls the API through the proxy and fails if a large answer has no \`Content-Encoding\`.
- When a component in the path is replaced, compare size, headers and latency before and after on a small share of the traffic.`,
    rubric: [
      {
        id: 'line',
        criterion:
          'Finds that transfer explains nearly all of the rise, and that the load balancer follows the same bytes.',
        points: 1,
      },
      {
        id: 'per-request',
        criterion:
          'Works out the size of an answer on the wire: about 20 KB in October and 100 KB in November.',
        points: 2,
      },
      {
        id: 'compression',
        criterion:
          'Compares it with the 98 and 101 KB inside the services, and concludes that compression was lost.',
        points: 2,
      },
      {
        id: 'rule-out',
        criterion:
          'Uses the daily figures to connect it with the proxy, and rules out the new fields and the new customer.',
        points: 2,
      },
      {
        id: 'today',
        criterion:
          'Tests one answer for its encoding, then switches compression on or goes back to the old proxy.',
        points: 1,
      },
      {
        id: 'watch',
        criterion:
          'Watches bytes for each request, or tests the encoding in the pipeline, instead of waiting for the bill.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt: `You run the platform of an online auction house. The promise is that 99.95% of requests succeed within 400 ms over 30 days. Today 99.98% do, and the p99 is 260 ms.

Traffic between the three zones costs $9,000 a month: 450 TB at $0.02. Of this, 330 TB are calls from \`search\` to \`offers\`, and 120 TB are the copies of the database, which you run on your own machines, in the two other zones. The calls carry 495 TB in all, and go to any copy at random.

\`offers\` has 12 copies, 4 in each zone, and they are 55% busy at the peak. One copy costs $150 a month. Half of the copies of \`search\` run in zone A, a quarter in each of the others.

Finance asks for $4,000 a month from this line. You have three ideas:

1. **Same-zone routing** for \`offers\`. One line of configuration, done today.
2. **Give up the third zone.** The 12 copies move to two zones, and the database keeps one other copy instead of two. It takes three weeks.
3. **Compress the calls** between \`search\` and \`offers\`, which are plain JSON today. A test on real answers made them 80% smaller, and added 0.3 ms to each call. It takes one week.

What do you propose, in which order, and what do you tell finance? Say what each idea does to the promise.`,
    modelAnswer: `**I propose idea 3 alone, keep idea 1 for later, and refuse idea 2.** It saves $5,280 a month, more than was asked, and leaves every copy where it is.

**Idea 3, compression.** 80% of the 330 TB that cross no longer do: 264,000 GB × $0.02 = $5,280. A call becomes 0.3 ms slower. Even a page that makes 20 calls one after another loses only 6 ms, and the p99 is 140 ms away from the limit. It needs some processor time on both sides, so I watch that at the peak. The rollout is gentle: the caller says that it accepts compressed answers, and both forms work side by side.

**Idea 1, same-zone routing.** On its own, it takes nearly all of the 330 TB off the line: $6,600. That is the largest number of the three, and the easiest to switch on. Look at the load first. Half of the callers are in zone A, which has a third of the copies: 50% × 3 = 1.5 times the average. At the peak, 55% × 1.5 = 82.5% busy in zone A, and about 41% in the others. Auctions end at fixed times, so peaks are sharp, and queues grow quickly at that level. An autoscaler that watches the average sees 55% and does nothing.

It can be repaired with 6 copies in zone A instead of 4, for 2 × $150 = $300 a month, or by spreading \`search\` evenly.

**The two savings overlap.** After the compression, the calls that cross are only 66 TB, or $1,320. Same-zone routing would then bring at most $1,320, or about $1,000 after paying for two more copies. For that amount I do not take the risk before the callers are spread evenly. Adding $5,280 and $6,600 would promise more than the $6,600 that the calls cost today.

**Idea 2, two zones.** With two zones, half of the calls cross instead of two thirds: 247.5 TB, so 82.5 TB less. The database saves one copy, 60 TB. Together 142.5 TB, or $2,850. It is the smallest saving, takes the longest, and has the highest price. If one of three zones fails today, 8 copies do the work of 12: 55% × 12 ÷ 8 = 82.5%. That is tight, and it holds. With two zones, 6 copies do it: 110%. Requests fail until new copies start. The promise allows 0.05% of failures, about 22 minutes in 30 days at average traffic, and fewer at the peak, and one such evening can use up all of it.

**The database copies stay.** $2,400 a month is the price of having the offers in three places.

**To finance:** “This line falls from $9,000 to about $3,700 a month, from next month. It costs one week of work, and customers will not notice it. We could have shown you a larger number today by sending calls only to the nearest servers. That would have overloaded a third of them in the last minutes of an auction. What remains is mostly the price of keeping the offers in three places, and I advise you to keep paying it.”

**What would change my mind.** If the callers were spread evenly, I would do idea 1 as well, for about $1,300. If the processors of \`offers\` were 85% busy, I would not add compression before giving them more room.`,
    rubric: [
      {
        id: 'compression',
        criterion: 'Works out about $5,280 for compression, and compares its delay with the p99.',
        points: 2,
      },
      {
        id: 'skew',
        criterion:
          'Works out that same-zone routing makes the copies in zone A about 82.5% busy at the peak.',
        points: 2,
      },
      {
        id: 'overlap',
        criterion:
          'Notices that the savings of ideas 1 and 3 overlap and cannot be added together.',
        points: 2,
      },
      {
        id: 'zone-loss',
        criterion:
          'Shows that with two zones the loss of one overloads the rest, and connects this with the promise.',
        points: 2,
      },
      {
        id: 'finance',
        criterion:
          'Gives finance an amount, a date, and what was refused and why, in words without jargon.',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
