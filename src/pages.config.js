import Betting from './pages/Betting';
import Calendar from './pages/Calendar';
import Finance from './pages/Finance';
import Fitness from './pages/Fitness';
import Goals from './pages/Goals';
import Home from './pages/Home';
import Intro from './pages/Intro';
import Milestones from './pages/Milestones';
import Reading from './pages/Reading';
import Tasks from './pages/Tasks';
import Trading from './pages/Trading';
import Travel from './pages/Travel';
import Wishlist from './pages/Wishlist';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Betting": Betting,
    "Calendar": Calendar,
    "Finance": Finance,
    "Fitness": Fitness,
    "Goals": Goals,
    "Home": Home,
    "Intro": Intro,
    "Milestones": Milestones,
    "Reading": Reading,
    "Tasks": Tasks,
    "Trading": Trading,
    "Travel": Travel,
    "Wishlist": Wishlist,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};