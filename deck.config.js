import CoverSlide from './src/slides/CoverSlide.jsx'
import AgendaSlide from './src/slides/AgendaSlide.jsx'
import LensesSlide from './src/slides/LensesSlide.jsx'
import RequirementsSlide from './src/slides/RequirementsSlide.jsx'
import LayersSlide from './src/slides/LayersSlide.jsx'
import HubSpokeSlide from './src/slides/HubSpokeSlide.jsx'
import AliasesSlide from './src/slides/AliasesSlide.jsx'
import TrainingSlide from './src/slides/TrainingSlide.jsx'
import AbuseSlide from './src/slides/AbuseSlide.jsx'
import EuSlide from './src/slides/EuSlide.jsx'
import IdentitySlide from './src/slides/IdentitySlide.jsx'
import TeamSlide from './src/slides/TeamSlide.jsx'
import SpendSlide from './src/slides/SpendSlide.jsx'
import HardeningSlide from './src/slides/HardeningSlide.jsx'
import SlzSlide from './src/slides/SlzSlide.jsx'
import DemoSlide from './src/slides/DemoSlide.jsx'
import QuestionsSlide from './src/slides/QuestionsSlide.jsx'

export default {
  id: 'contoso-ai-governance',
  title: 'Contoso AI governance · Architecture deep dive',
  subtitle: 'Azure AI Gateway, Microsoft Foundry and the EU Data Zone',
  description:
    'Architecture deep dive for Contoso: central models and tools on Azure AI Gateway, in the EU Data Zone, with nothing used for training.',
  icon: '◐',
  accent: '#1f4fd1',
  // Custom theme; its authoring rules are in src/themes/contoso.descriptor.md.
  theme: './src/themes/contoso.css',
  appearance: 'light',
  order: 1,
  hiddenSlides: [],
  slides: [
    CoverSlide,
    AgendaSlide,
    LensesSlide,
    RequirementsSlide,
    LayersSlide,
    HubSpokeSlide,
    AliasesSlide,
    TrainingSlide,
    AbuseSlide,
    EuSlide,
    IdentitySlide,
    TeamSlide,
    SpendSlide,
    HardeningSlide,
    SlzSlide,
    DemoSlide,
    QuestionsSlide,
  ],
}
