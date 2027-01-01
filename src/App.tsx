import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { AccountBanner } from './components/AccountBanner'
import { AmbientBackground } from './components/AmbientBackground'
import { AuthModal } from './components/AuthModal'
import { Footer } from './components/Footer'
import { ToastStack } from './components/GlassPrimitives'
import { Hero } from './components/Hero'
import { Navbar } from './components/Navbar'
import { ProjectHub } from './components/ProjectHub'
import { AdminPortal } from './components/admin/AdminPortal'
import { LornetProvider, useLornet } from './context/LornetContext'

function LornetShell() {
  const { view, canAccessAdmin, toasts, dismissToast } = useLornet()

  return (
    <div className="relative flex min-h-screen flex-col text-slate-100">
      <AmbientBackground />
      <Navbar />

      <div className="flex-1">
        <AnimatePresence mode="wait">
          {view === 'admin' && canAccessAdmin ? (
            <motion.div
              key="admin-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <AdminPortal />
            </motion.div>
          ) : (
            <motion.main
              key="hub-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Hero />
              <AccountBanner />
              <ProjectHub />
              <Footer />
            </motion.main>
          )}
        </AnimatePresence>
      </div>

      <AuthModal />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LornetProvider>
        <LornetShell />
      </LornetProvider>
    </MotionConfig>
  )
}
