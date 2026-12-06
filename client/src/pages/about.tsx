/**
 * About page displaying project information, sponsors, and developer team members.
 */
import DeveloperCard from '../components/DeveloperCard';
import useDocumentTitle from '../hooks/useDocumentTitle';

const About = () => {
  useDocumentTitle('About');
  return (
    <div className="yr-page flex min-h-screen flex-col items-center px-5 py-8 sm:px-8">
      <div className="yr-panel max-w-5xl rounded-card p-5 text-center sm:p-8">
        <p className="yr-kicker mb-3">About the project</p>
        <h1 className="yr-display mb-7 text-4xl font-semibold leading-tight text-ink sm:text-5xl sm:leading-none">
          Welcome to y/labs
        </h1>
        <p className="mb-10 text-lg leading-relaxed text-ink-soft">
          y/labs is a{' '}
          <a
            href={'https://yalecomputersociety.org/'}
            target="_blank"
            rel="noopener noreferrer"
            className="yr-link rounded-control yr-focus-ring"
          >
            Yale Computer Society
          </a>{' '}
          project that puts research at Yale in one searchable place. Start from a topic, a method,
          or a question you care about. You do not need to already know the lab or the professor by
          name. Every profile points back to the official sources behind it, so you can judge the
          fit yourself.
        </p>
        <h2 className="yr-display mb-7 text-3xl font-semibold text-ink">Help improve y/labs</h2>
        <p className="mb-10 text-lg leading-relaxed text-ink-soft">
          We are still building. Right now we are widening y/labs coverage and pathways, tying more
          openings back to the sources that support them, and smoothing out the browsing experience.
          If something is broken, wrong, or annoying, or if there is something you want added, tell
          us in the{' '}
          <a
            href={
              'https://docs.google.com/forms/d/e/1FAIpQLSf2BE6MBulJHWXhDDp3y4Nixwe6EH0Oo9X1pTo976-KrJKv5g/viewform?usp=dialog'
            }
            target="_blank"
            rel="noopener noreferrer"
            className="yr-link rounded-control yr-focus-ring"
          >
            feedback form
          </a>
          .
        </p>
        <a
          href="https://yalecomputersociety.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="yr-pressable inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control yr-focus-ring"
        >
          <img
            src="/assets/icons/ycs-icon.png"
            alt="Yale Computer Society website"
            width={40}
            height={40}
            className="inline-block mx-2"
          />
        </a>
        <a
          href="https://github.com/YaleComputerSociety/ylabs"
          target="_blank"
          rel="noopener noreferrer"
          className="yr-pressable inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control yr-focus-ring"
        >
          <img
            src="/assets/icons/github-icon.png"
            alt="y/labs GitHub"
            width={40}
            height={40}
            className="inline-block mx-2"
          />
        </a>
        <a
          href="https://www.hudsonrivertrading.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="yr-pressable inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control yr-focus-ring"
        >
          <img
            src="/assets/logos/HudsonRiverTrading.png"
            alt="Hudson River Trading"
            width={40}
            height={40}
            className="inline-block mx-2"
          />
        </a>
        <a
          href="https://www.minimax.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="yr-pressable inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control yr-focus-ring"
        >
          <img
            src="/assets/logos/MiniMax.png"
            alt="MiniMax"
            width={40}
            height={40}
            className="inline-block mx-2"
          />
        </a>
      </div>
      <div className="mt-16 max-w-6xl text-center">
        <h2 className="yr-display mb-10 text-3xl font-semibold text-ink">Meet our team</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-16">
          {currentDevelopers.map((developer) => (
            <div key={developer.name} className="yr-card rounded-card p-3">
              <DeveloperCard developer={developer}></DeveloperCard>
            </div>
          ))}
        </div>
        <h2 className="yr-display mb-10 text-3xl font-semibold text-ink">y/labs alumni</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {pastDevelopers.map((developer) => (
            <div key={developer.name} className="yr-card rounded-card p-3">
              <DeveloperCard developer={developer}></DeveloperCard>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const currentDevelopers = [
  {
    name: 'Peter Yu',
    position: 'Development Lead',
    image: '/assets/developers/Peter Yu.png',
    location: 'Choudrant, LA',
    linkedin:
      'https://www.linkedin.com/in/peter-yu-395b641b4?utm_source=share_via&utm_content=profile&utm_medium=member_ios',
  },
  {
    name: 'Tanav Prabhu',
    position: 'Development Lead',
    image: '/assets/developers/Tanav Prabhu.jpg',
    location: 'Milton, GA',
    linkedin:
      'https://www.linkedin.com/in/tanavprabhu?utm_source=share_via&utm_content=profile&utm_medium=member_ios',
  },
  {
    name: 'Sebastian Gonzalez',
    image: '/assets/developers/SebastianGonzalez.jpeg',
    position: 'Developer',
    location: 'Montclair, NJ',
    github: 'https://github.com/Seb-G0',
    linkedin: 'https://www.linkedin.com/in/sebastian-ravi-gonzalez/',
  },
  {
    name: 'Quntao Zheng',
    image: '/assets/developers/QuntaoZheng.jpeg',
    position: 'Developer',
    location: 'New York, NY',
    github: 'https://github.com/quntao-z',
    linkedin: 'https://www.linkedin.com/in/quntao-zheng/',
  },
  {
    name: 'Christian Phanhthourath',
    position: 'Developer',
    image: '/assets/developers/ChristianPhanhthourath.jpeg',
    location: 'Marietta, GA',
    github: 'https://github.com/cphanhth',
    linkedin: 'https://linkedin.com/in/christianphanhthourath',
  },
  {
    name: 'Frank Hu',
    position: 'Developer',
    image: '/assets/developers/FrankHu.jpeg',
    location: 'Darien, CT',
    website: 'https://jinfanhu.com',
    github: 'https://github.com/jinfanfrankhu',
    linkedin: 'https://www.linkedin.com/in/jinfanfrankhu',
  },
  {
    name: 'Jaewon Cha',
    position: 'Developer',
    image: '/assets/developers/JaewonCha.jpg',
    location: 'Glen Allen, VA',
    github: 'https://github.com/keifnao',
    linkedin: 'https://www.linkedin.com/in/jaewon-cha-4359b1262/',
  },
  {
    name: 'Amanda Lai',
    position: 'Developer',
    image: '/assets/developers/AmandaLai.jpeg',
    location: 'Milpitas, CA',
    linkedin: 'https://linkedin.com/in/amanda-lai-346b75296',
  },
  {
    name: 'Safa Fatima',
    position: 'Developer',
    image: '/assets/developers/SafaFatima.jpeg',
    location: 'Fort Worth, TX',
    github: 'https://github.com/safafatima936',
    linkedin: 'https://www.linkedin.com/in/safa-fatima-b8a599380/',
  },
];

const pastDevelopers = [
  {
    name: 'Julian Lee',
    position: 'Founder',
    location: 'New York, NY',
    github: 'https://github.com/JulianLee123',
  },
  {
    name: 'Ryan Fernandes',
    position: 'Development Lead',
    image: '/assets/developers/RyanFernandes.jpeg',
    location: 'Natick, MA',
    linkedin: 'https://www.linkedin.com/in/ryan-fernandes-088109284/',
    github: 'https://github.com/Ryfernandes',
  },
  {
    name: 'Isabel Rancu',
    position: 'Research & Strategy Advisor',
    image: '/assets/developers/IsabelRancu.jpeg',
    location: 'Anderson, SC',
  },
  {
    name: 'Dohun Kim',
    position: 'Developer',
    image: '/assets/developers/DohunKim.jpeg',
    location: 'Anyang-si, South Korea',
    github: 'https://github.com/rlaehgnss',
    linkedin: 'https://www.linkedin.com/in/dohun-kim-848028251/',
  },
  {
    name: 'Alan Zhong',
    image: '/assets/developers/AlanZhong.jpeg',
    position: 'Developer',
    location: 'Basking Ridge, NJ',
    github: 'https://github.com/azh248',
    linkedin: 'https://www.linkedin.com/in/azhong248/',
  },
  {
    name: 'Christina Xu',
    position: 'Developer',
    image: '/assets/developers/ChristinaXu.jpeg',
    location: 'Lincoln, Nebraska',
    github: 'https://github.com/shadaxiong',
  },
  {
    name: 'Chloe Wu',
    position: 'Developer',
    image: '/assets/developers/Chloe Wu.JPG',
    location: 'Corona, CA',
  },
  {
    name: 'David Sadka',
    position: 'Developer',
    image: '/assets/developers/David Sadka.png',
    location: 'Brookline, MA',
  },
  {
    name: 'Miles Yamner',
    position: 'Developer',
    location: 'New York, NY',
  },
  {
    name: 'Landon Hellman',
    position: 'Developer',
    location: 'Santa Barbara, CA',
  },
];

export default About;
