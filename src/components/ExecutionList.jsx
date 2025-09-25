import { useState, useEffect } from "react";

// Component to handle authenticated screenshot loading
const ScreenshotImage = ({ screenshot, index }) => {
  const [imageSrc, setImageSrc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const loadImage = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setError(true);
          setLoading(false);
          return;
        }

        const response = await fetch(`/api/screenshots/${screenshot}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        setImageSrc(objectUrl);
        setLoading(false);
      } catch (err) {
        console.error("Error loading screenshot:", err);
        setError(true);
        setLoading(false);
      }
    };

    loadImage();

    // Cleanup object URL when component unmounts
    return () => {
      if (imageSrc) {
        URL.revokeObjectURL(imageSrc);
      }
    };
  }, [screenshot]);

  if (loading) {
    return (
      <div className="bg-gray-100 border border-gray-300 rounded p-4 text-center text-gray-500">
        <p className="text-sm">Loading screenshot...</p>
      </div>
    );
  }

  if (error || !imageSrc) {
    return (
      <div className="bg-gray-100 border border-gray-300 rounded p-4 text-center text-gray-500">
        <p className="text-sm">Screenshot not available</p>
        <p className="text-xs text-gray-400 mt-1">{screenshot}</p>
      </div>
    );
  }

  return (
    <img
      src={imageSrc}
      alt={`Execution screenshot ${index + 1}`}
      className="w-full h-auto rounded border"
    />
  );
};

const ExecutionList = ({ executions, onExecutionDeleted }) => {
  const [expandedId, setExpandedId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  const getStatusColor = (status) => {
    switch (status) {
      case "success":
        return "bg-green-100 text-green-800";
      case "failed":
        return "bg-red-100 text-red-800";
      case "running":
        return "bg-blue-100 text-blue-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "success":
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
              clipRule="evenodd"
            />
          </svg>
        );
      case "failed":
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        );
      case "running":
        return (
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        );
      case "pending":
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
              clipRule="evenodd"
            />
          </svg>
        );
      default:
        return null;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleString();
  };

  const toggleExpanded = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleDeleteExecution = async (executionId) => {
    setDeletingId(executionId);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Please log in again");
        return;
      }

      const response = await fetch(`/api/executions/${executionId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (result.success) {
        // Call the callback to refresh the executions list
        if (onExecutionDeleted) {
          onExecutionDeleted();
        }
        setShowDeleteConfirm(null);
      } else {
        alert(`Failed to delete execution: ${result.error}`);
      }
    } catch (error) {
      console.error("Error deleting execution:", error);
      alert("Failed to delete execution");
    } finally {
      setDeletingId(null);
    }
  };

  if (executions.length === 0) {
    return (
      <div className="text-center py-12">
        <svg
          className="mx-auto h-12 w-12 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
          />
        </svg>
        <h3 className="mt-2 text-sm font-medium text-gray-900">
          No executions
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          Executions will appear here when automations run.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white shadow overflow-hidden sm:rounded-md">
      <ul className="divide-y divide-gray-200">
        {executions.map((execution) => (
          <li key={execution.id}>
            <div className="px-4 py-4 sm:px-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                        execution.status
                      )}`}
                    >
                      {getStatusIcon(execution.status)}
                      <span className="ml-1 capitalize">
                        {execution.status}
                      </span>
                    </span>
                  </div>
                  <div className="ml-4">
                    <div className="flex items-center">
                      <p className="text-sm font-medium text-gray-900">
                        {execution.automation_name}
                      </p>
                    </div>
                    <p className="text-sm text-gray-500">
                      Target: {execution.target_class_name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => toggleExpanded(execution.id)}
                    className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                  >
                    {expandedId === execution.id
                      ? "Hide Details"
                      : "Show Details"}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(execution.id)}
                    className="text-red-600 hover:text-red-900 text-sm font-medium"
                    disabled={deletingId === execution.id}
                  >
                    {deletingId === execution.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>

              <div className="mt-2 sm:flex sm:justify-between">
                <div className="sm:flex">
                  <p className="flex items-center text-sm text-gray-500">
                    <svg
                      className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Created: {formatDate(execution.created_at)}
                  </p>
                  {execution.started_at && (
                    <p className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0 sm:ml-6">
                      <svg
                        className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Started: {formatDate(execution.started_at)}
                    </p>
                  )}
                  {execution.completed_at && (
                    <p className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0 sm:ml-6">
                      <svg
                        className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Completed: {formatDate(execution.completed_at)}
                    </p>
                  )}
                </div>
              </div>

              {expandedId === execution.id && (
                <div className="mt-4 border-t pt-4">
                  {execution.error_message && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-red-800 mb-2">
                        Error Message:
                      </h4>
                      <div className="bg-red-50 border border-red-200 rounded-md p-3">
                        <p className="text-sm text-red-700">
                          {execution.error_message}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Display Screenshots */}
                  {execution.metadata &&
                    execution.metadata.screenshots &&
                    execution.metadata.screenshots.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-sm font-medium text-gray-800 mb-2">
                          Screenshots:
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {execution.metadata.screenshots.map(
                            (screenshot, index) => (
                              <div
                                key={index}
                                className="border border-gray-200 rounded-md p-3"
                              >
                                <h5 className="text-xs font-medium text-gray-600 mb-2">
                                  {screenshot}
                                </h5>
                                <div className="relative">
                                  <ScreenshotImage
                                    screenshot={screenshot}
                                    index={index}
                                  />
                                </div>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}

                  {/* Display Execution Steps */}
                  {execution.metadata &&
                    execution.metadata.steps &&
                    execution.metadata.steps.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-sm font-medium text-gray-800 mb-2">
                          Execution Steps:
                        </h4>
                        <div className="bg-gray-50 border border-gray-200 rounded-md p-3 max-h-64 overflow-y-auto">
                          <div className="space-y-2">
                            {execution.metadata.steps.map((step, index) => (
                              <div
                                key={index}
                                className="flex items-start space-x-3"
                              >
                                <div className="flex-shrink-0">
                                  <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">
                                    {index + 1}
                                  </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center space-x-2">
                                    <p className="text-sm font-medium text-gray-900">
                                      {step.step}
                                    </p>
                                    <span className="text-xs text-gray-500">
                                      {new Date(
                                        step.timestamp
                                      ).toLocaleTimeString()}
                                    </span>
                                  </div>
                                  {step.details &&
                                    Object.keys(step.details).length > 0 && (
                                      <div className="mt-1">
                                        <pre className="text-xs text-gray-600 bg-white p-2 rounded border">
                                          {JSON.stringify(
                                            step.details,
                                            null,
                                            2
                                          )}
                                        </pre>
                                      </div>
                                    )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <svg
                  className="h-6 w-6 text-red-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mt-2">
                Delete Execution
              </h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500">
                  Are you sure you want to delete this execution? This action
                  cannot be undone and will also delete all associated
                  screenshots.
                </p>
              </div>
              <div className="flex justify-center space-x-4 mt-4">
                <button
                  onClick={() => setShowDeleteConfirm(null)}
                  className="px-4 py-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteExecution(showDeleteConfirm)}
                  disabled={deletingId === showDeleteConfirm}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                >
                  {deletingId === showDeleteConfirm ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExecutionList;
