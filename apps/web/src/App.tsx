import { Link, Route, Routes } from "react-router-dom";
import CreateInterviewScreen from "./screens/CreateInterviewScreen";
import InterviewSessionScreen from "./screens/InterviewSessionScreen";
import ReviewScreen from "./screens/ReviewScreen";

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-bold text-gray-900">
            Interview Bot
          </Link>
          <Link
            to="/"
            className="text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            New Interview
          </Link>
        </div>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<CreateInterviewScreen />} />
          <Route path="/interview/:id" element={<InterviewSessionScreen />} />
          <Route path="/interview/:id/review" element={<ReviewScreen />} />
        </Routes>
      </main>
    </div>
  );
}
