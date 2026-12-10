import { Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-base font-bold text-white">
            LT
          </div>
          <span className="text-lg font-semibold">Life Tracker</span>
        </div>
        <div className="card sm:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
