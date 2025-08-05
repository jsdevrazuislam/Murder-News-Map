import { Skeleton } from "@/components/ui/skeleton";

function MapSkeleton() {
    return (
        <div className="relative w-full h-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center">
                <Skeleton className="h-full w-full rounded-none" />
            </div>

            <div className="absolute top-4 right-4 z-10 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm p-4 rounded-lg shadow-lg space-y-4 w-48">
                <div className="space-y-2">
                    <Skeleton className="h-4 w-20 bg-gray-300 dark:bg-gray-600" />
                    <Skeleton className="h-10 w-full bg-gray-200 dark:bg-gray-700" />
                </div>
                <div className="space-y-2">
                    <Skeleton className="h-4 w-24 bg-gray-300 dark:bg-gray-600" />
                    <Skeleton className="h-10 w-full bg-gray-200 dark:bg-gray-700" />
                </div>
            </div>

            <div className="absolute top-4 left-4 z-10 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm p-4 rounded-lg shadow-lg">
                <Skeleton className="h-8 w-64 bg-gray-300 dark:bg-gray-600" />
            </div>

            <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="animate-pulse flex flex-col items-center">
                    <div className="h-12 w-12 bg-blue-500 rounded-full flex items-center justify-center mb-2">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="white"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-6 w-6"
                        >
                            <path d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-9-9 9 9 0 0 1 9-9 9 9 0 0 1 9 9z" />
                        </svg>
                    </div>
                    <Skeleton className="h-4 w-32 bg-blue-500/30 dark:bg-blue-500/20" />
                </div>
            </div>
        </div>
    );
}

export default MapSkeleton;
