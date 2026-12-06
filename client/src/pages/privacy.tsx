import { useContext } from 'react';

import ConfigContext from '../contexts/ConfigContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { ACCOUNT_DATA_CONTROLS_FLAG } from '../utils/accountData';
import { PRIVACY_CONTACT_EMAIL, PRIVACY_CONTACT_MAILTO } from '../utils/privacyContact';
import { EXTERNAL_LINK_REL } from '../utils/url';
import DirectoryRemovalRequestSentence from '../components/privacy/DirectoryRemovalRequestSentence';
import {
  ACTIVITY_RECORD_RETENTION_DAYS_LABEL,
  PRIVACY_PAGE_TITLE,
  PRIVACY_QUESTIONS_URL,
  SESSION_COOKIE_LIFETIME_DAYS,
} from '../utils/privacyNotice';

const SECTION_HEADING_CLASS = 'text-xl font-semibold text-ink';
const BODY_CLASS = 'mt-3 text-base leading-relaxed text-ink-soft';
const LIST_CLASS = 'mt-3 list-disc space-y-2 pl-5 text-base leading-relaxed text-ink-soft';

const Section = ({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) => (
  <section className="mt-10" aria-labelledby={id}>
    <h2 id={id} className={SECTION_HEADING_CLASS}>
      {title}
    </h2>
    {children}
  </section>
);

const Privacy = () => {
  useDocumentTitle(PRIVACY_PAGE_TITLE);
  const { features, selfServeAccountDeletion } = useContext(ConfigContext);
  const selfServeDataControls = features[ACCOUNT_DATA_CONTROLS_FLAG] === true;
  const selfServeDeletion = selfServeDataControls && selfServeAccountDeletion;
  return (
    <div className="yr-page flex min-h-screen flex-col items-center px-5 py-8 sm:px-8">
      <article className="yr-panel w-full max-w-3xl rounded-card p-5 sm:p-8">
        <p className="yr-kicker mb-3">Privacy</p>
        <h1 className="yr-display text-4xl font-semibold leading-tight text-ink sm:text-5xl sm:leading-none">
          What y/labs collects
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-ink-soft">
          y/labs is a student-built directory of research at Yale. This page lists what it collects
          when you use it, who receives it, and how long it is kept. It describes the site as it
          runs today.
        </p>

        <Section id="browsing" title="If you browse without signing in">
          <p className={BODY_CLASS}>
            y/labs keeps no record of who you are or what you looked at. It does set a session
            cookie and its signature, which carry only a random id used to limit how fast one
            browser can send requests, and your browser keeps a few y/labs notes to itself: whether
            you were last signed in, which first-save tips you have seen, and where to return after
            signing out. Two things still leave your browser:
          </p>
          <ul className={LIST_CLASS}>
            <li>
              The text of a research search is sent to OpenAI to turn it into a search vector, so
              y/labs can find research that matches its meaning. When result reordering is turned
              on, y/labs can also send that text to an OpenAI model, together with the public names
              and descriptions of the research it found, to put the closest matches first. Neither
              request carries your account or browser id, even when you are signed in.
            </li>
            <li>
              Fonts load from Google Fonts, and some photos load from Yale, Cloudinary and Yalies.
              As with any web page, those servers see your IP address when your browser fetches
              them.
            </li>
          </ul>
        </Section>

        <Section id="signing-in" title="When you sign in">
          <p className={BODY_CLASS}>
            Sign-in goes through Yale CAS, so y/labs never sees your password. At each sign-in
            y/labs looks you up on Yalies and stores your netid, email address, first and last name,
            and your role at Yale, such as student or faculty. If you work at Yale, it also stores
            your job title and department. Your saved research, plans, stages and notes are stored
            with your account until you delete them or delete your account.
          </p>
          <p className={BODY_CLASS}>
            While you are signed in, y/labs asks Yalemoji, another y/cs product, for your avatar
            using your netid. The avatar images load from Yalemoji&apos;s Google Cloud Storage,
            which sees your IP address when your browser fetches them.
          </p>
          <p className={BODY_CLASS}>
            Signing in adds your netid and your role at Yale to the same session cookie, beside the
            random id, along with a random sign-in id, the time you signed in, and a few account
            flags, such as whether you are an administrator. It keeps you signed in for up to{' '}
            {SESSION_COOKIE_LIFETIME_DAYS} days. When you make a change that needs it, such as
            deleting your data or asking to be removed, the cookie also holds a random token that
            shows the request came from y/labs.
          </p>
        </Section>

        <Section id="activity" title="Your activity on y/labs">
          <p className={BODY_CLASS}>
            While you are signed in, y/labs records what you do on it: the searches you run,
            including their text and filters, the results you see, the pages you open, the links you
            follow, and what you save, compare or plan. Each record is kept with your netid for{' '}
            {ACTIVITY_RECORD_RETENTION_DAYS_LABEL} days (three years) and then deleted
            automatically.
          </p>
          <p className={BODY_CLASS}>
            y/labs administrators can read these records, including one student&apos;s activity, to
            understand how the site is used and to improve search. They are not shared outside
            y/labs.
          </p>
        </Section>

        <Section id="product-analytics" title="Product analytics and session replay">
          <p className={BODY_CLASS}>
            On yalelabs.io, and only while you are signed in, y/labs uses PostHog, a product
            analytics service, to see where students click and where pages are slow or broken. It
            does not run on any other copy of the site, or for administrators.
          </p>
          <ul className={LIST_CLASS}>
            <li>
              PostHog receives page views, clicks, page speed, errors, and a replay of how the page
              moved. The replay masks all text and everything you type, and records no request
              bodies or headers.
            </li>
            <li>
              Your netid is removed from the events y/labs sends, and PostHog knows you only by a
              random id plus your role at Yale. Web addresses are sent without anything after the ?
              or #, so search terms and filters are never sent, and search engines&apos; search
              words are removed too. PostHog runs only once y/labs has given your account that
              random id; without one, nothing is measured, so PostHog never assigns an id of its
              own.
            </li>
            <li>
              PostHog stores nothing in your browser: no cookie and no local storage. It does not
              run if your browser sends Do Not Track.
            </li>
            <li>
              PostHog runs in the United States and does not keep your IP address. PostHog keeps
              session replays for 30 days and other events for 1 year.
            </li>
          </ul>
        </Section>

        <Section id="error-reports" title="Error reports">
          <p className={BODY_CLASS}>
            When the site breaks, an error report can be sent to Sentry so it can be fixed. A report
            carries the error, the page address with ids and search terms removed, your browser
            type, and the pages you moved between just before it. It carries no account details, no
            cookies and no request contents.
          </p>
        </Section>

        <Section id="your-data" title="Download or delete your data">
          {selfServeDataControls && !selfServeDeletion && (
            <p className={BODY_CLASS}>
              On your dashboard, under Your data, you can download a copy of everything y/labs keeps
              with your account. To have it deleted, email the address below.
            </p>
          )}
          {selfServeDeletion && (
            <>
              <p className={BODY_CLASS}>
                On your dashboard, under Your data, you can download a copy of everything y/labs
                keeps with your account, or delete it. To delete it, you type &ldquo;delete my
                data&rdquo; and y/labs asks you to enter your Yale password again. Deleting cannot
                be undone. It usually takes effect at once; if it can&apos;t, for example because
                your account is linked to an entry in the directory, y/labs tells you and you can
                email us.
              </p>
              <ul className={LIST_CLASS}>
                <li>
                  It removes your account, your saved research and plans, and your activity records,
                  including the text of your searches, and asks PostHog to delete what it collected
                  about you. y/labs keeps monthly counts of activity by type, which do not identify
                  you, and a record that the deletion happened, which names you only by a one-way
                  hash of your netid.
                </li>
                <li>
                  Correction reports you sent are kept, because they are about public directory
                  pages. Your name, netid and email are removed from them, but anything you typed in
                  the note stays.
                </li>
                <li>
                  If you were a y/labs administrator, your administrator access is revoked rather
                  than deleted, and the records of administrator actions you took still name your
                  netid.
                </li>
                <li>
                  If you also signed in to another copy of y/labs, such as its beta site, a
                  maintainer deletes that account too, in a separate run. If you sign in again
                  later, you start with a new, empty account.
                </li>
              </ul>
            </>
          )}
          <p className={BODY_CLASS}>
            If you cannot sign in, or want y/labs to send you a copy of your data or delete it for
            you, email{' '}
            <a
              href={PRIVACY_CONTACT_MAILTO}
              className="yr-link yr-focus-ring rounded-control break-words"
            >
              {PRIVACY_CONTACT_EMAIL}
            </a>{' '}
            from your Yale address. You will get an answer within 30 days. Do not send a request
            about your own data as a GitHub issue, because issues are public.
          </p>
        </Section>

        <Section id="listed" title="If y/labs lists you">
          <p className={BODY_CLASS}>
            y/labs builds its directory from public Yale web pages (official profiles, department
            and lab pages, roster lists), from the Yalies directory, and from public grant records.
            Maintainers refresh it from time to time, not on a fixed schedule.
          </p>
          <p className={BODY_CLASS}>
            y/labs sends text from those public pages, including the names on them, to OpenAI to
            write the descriptions, summaries and topics it shows, and to read lab and center
            websites, including who leads or belongs to them. To build its search index, it also
            sends each listing&apos;s name, people, departments, topics and description to OpenAI.
          </p>
          <p className={BODY_CLASS}>
            If something y/labs shows about you is wrong, sign in and use Report an issue with this
            page on the listing.
          </p>
          <DirectoryRemovalRequestSentence className={BODY_CLASS} />
          <p className={BODY_CLASS}>
            If you ask to be removed from y/labs, the request stores only your netid, the listing it
            matched, the request status, when it was made and decided, and which maintainer decided
            it. A maintainer applies an accepted request, and it reaches the live site with the next
            update.
          </p>
          <p className={BODY_CLASS}>
            The removal itself keeps only one-way keyed hashes of your netid, email, ORCID iD,
            profile links and name, so y/labs can keep leaving you out.
          </p>
        </Section>

        <Section id="questions" title="Questions">
          <p className={BODY_CLASS}>
            For general questions about this page, open an issue on the{' '}
            <a
              href={PRIVACY_QUESTIONS_URL}
              target="_blank"
              rel={EXTERNAL_LINK_REL}
              className="yr-link yr-focus-ring rounded-control"
            >
              y/labs GitHub repository
            </a>
            . Issues there are public, so do not include personal details in one; send anything
            about your own data to {PRIVACY_CONTACT_EMAIL}.
          </p>
        </Section>
      </article>
    </div>
  );
};

export default Privacy;
