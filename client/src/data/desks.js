// Content for the three "desk" pages, keyed by URL slug (/desk/:slug).
// Each is rendered by the single DeskPage component.
const desks = {
  principal: {
    slug: "principal",
    path: "/from-principal-s-desk",
    role: "Principal",
    photo: "/assets/leadership/principal.jpeg",
    title: "From Principal's Desk",
    name: "Prof. Kishore Ghosh",
    qualification: "M.E in CST from IIEST (Shibpur), B.E",
    designation: "Principal, SRIST",
    color: "coral",
    paragraphs: [
      "SRIST aka Shree Ramkrishna Institute of Science and Technology, not only believes in dreams but also strives to turn them into reality. All efforts are pooled in to develop leadership qualities, interpersonal skills, creativity, human skills along with strong values and morals.",
      "We have continuous integration with industry through training and various projects. We are constantly innovating and setting new goals. The Institute has an environment conducive to the intellectual, moral and physical development of it's students. We have a team of dedicated, experienced and highly qualified teachers, who, through motivation, counselling and training, prepare our students to meet the challenges of the modern era. Our thrust is to provide higher standards of education thus, enabling our students to achieve professional competence in their chosen fields."
    ]
  },
  director: {
    slug: "director",
    path: "/from-director-s-desk",
    role: "Director",
    photo: "/assets/leadership/director.png",
    title: "From Director's Desk",
    name: "Dr. Nandan Gupta",
    qualification: "MBBS, MBA (IIM)",
    designation: "Director, SRIST",
    color: "teal",
    paragraphs: [
      "The quality of an organization is known by the quality of its people. Consequently creating human resource asset has become a top priority not only for organizations but also for responsive educational institutions like us who can serve the industry by offering talent to the industry.",
      "The location of our campus is very scenic. Vast expanse of greens enrich and refresh the minds of everyone associated with our institute. Close proximity with Narendrapur Ramkrishna Mission as a student has driven me always to establish an institute where the cultural heritage of India will be blended with the latest methods of Western professional educational technique. The Institute has a faculty that combines the best in academic and practical experience. Our aim is not only to make excellent engineers but also to make good human beings."
    ]
  },
  chairman: {
    slug: "chairman",
    path: "/from-chairman-s-desk",
    role: "Chairman",
    photo: "/assets/leadership/chairman.webp",
    title: "From Chairman's Desk",
    name: "Dr. Ashoke Binaykia",
    qualification: "MS",
    designation: "Chairman, SRIST",
    color: "violet",
    paragraphs: [
      "Welcome to Shree Ramkrishna Institute of Science and Technology. You are about to start a new journey in your life, a journey that will help you to identify your true dreams and aspirations to shape your future.",
      "Our institute strives to arouse students' strong feelings for their dreams of reaching the top, whatever field they choose, wherever they want to go and inspires them to ask themselves what they are meant for, and to find out what is hidden within them — the innate quality of great leader. It should be remembered that only you hold the keys of your destiny."
    ]
  }
};

export default desks;

// Array form, handy for generating routes/nav links.
export const deskList = Object.values(desks);
