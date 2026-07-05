import { EmailProvider } from './context/EmailContext.js'
import { Dashboard } from './components/Dashboard.js'

function App() {
  return (
    <EmailProvider>
      <Dashboard />
    </EmailProvider>
  )
}

export default App
