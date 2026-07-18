import { Route, Routes } from 'react-router'
import { RequireAuth } from '@/auth/AuthProvider'
import { Header } from '@/components/Header'
import { EventPage } from '@/pages/EventPage'
import { Landing } from '@/pages/Landing'
import { NewEvent } from '@/pages/NewEvent'

function App() {
  return (
    <div className="min-h-svh">
      <Header />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/new"
          element={
            <RequireAuth>
              <NewEvent />
            </RequireAuth>
          }
        />
        <Route
          path="/e/:id"
          element={
            <RequireAuth>
              <EventPage />
            </RequireAuth>
          }
        />
      </Routes>
    </div>
  )
}

export default App
