import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AutomationForm from "./AutomationForm";
import AutomationList from "./AutomationList";
import ExecutionList from "./ExecutionList";

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [automations, setAutomations] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingAutomation, setEditingAutomation] = useState(null);
  const [activeTab, setActiveTab] = useState("automations");
  const navigate = useNavigate();

  const token = localStorage.getItem("token");

  const fetchAutomations = async () => {
    try {
      console.log("🔍 Fetching automations...");
      const response = await fetch("/api/automations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log("📡 Automations response status:", response.status);
      const data = await response.json();
      console.log("📋 Automations data:", data);
      if (data.success) {
        setAutomations(data.automations);
        console.log("✅ Automations loaded:", data.automations.length);
      } else {
        console.error("❌ Automations fetch failed:", data.error);
      }
    } catch (error) {
      console.error("❌ Error fetching automations:", error);
    }
  };

  const fetchExecutions = async () => {
    try {
      console.log("🔍 Fetching executions...");
      const response = await fetch("/api/executions", {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log("📡 Executions response status:", response.status);
      const data = await response.json();
      console.log("📋 Executions data:", data);
      if (data.success) {
        setExecutions(data.executions);
        console.log("✅ Executions loaded:", data.executions.length);
      } else {
        console.error("❌ Executions fetch failed:", data.error);
      }
    } catch (error) {
      console.error("❌ Error fetching executions:", error);
    }
  };

  useEffect(() => {
    const userData = localStorage.getItem("user");

    if (!token || !userData) {
      navigate("/");
      return;
    }

    // Verify token with server
    fetch("/api/auth/verify", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setUser(JSON.parse(userData));
          fetchAutomations();
          fetchExecutions();
        } else {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/");
        }
      })
      .catch(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
      })
      .finally(() => setLoading(false));
  }, [navigate, token]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/");
    }
  };

  const handleSaveAutomation = async (automationData) => {
    try {
      const url = editingAutomation
        ? `/api/automations/${editingAutomation.id}`
        : "/api/automations";
      const method = editingAutomation ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(automationData),
      });

      const data = await response.json();

      if (data.success) {
        setShowForm(false);
        setEditingAutomation(null);
        fetchAutomations();
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      throw error;
    }
  };

  const handleEditAutomation = (automation) => {
    setEditingAutomation(automation);
    setShowForm(true);
  };

  const handleDeleteAutomation = async (id) => {
    try {
      const response = await fetch(`/api/automations/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();
      if (data.success) {
        fetchAutomations();
      }
    } catch (error) {
      console.error("Error deleting automation:", error);
    }
  };

  const handleToggleAutomation = async (id, isActive) => {
    try {
      const response = await fetch(`/api/automations/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: isActive }),
      });

      const data = await response.json();
      if (data.success) {
        fetchAutomations();
      }
    } catch (error) {
      console.error("Error toggling automation:", error);
    }
  };

  const handleExecuteAutomation = async (id) => {
    try {
      console.log(`🚀 Executing automation ${id}...`);
      const response = await fetch(`/api/automations/${id}/execute`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      console.log("📊 Execution response:", data);

      if (data.success) {
        alert(
          `✅ Automation executed successfully!\nExecution ID: ${data.executionId}`
        );
        // Refresh executions to show the new execution
        fetchExecutions();
      } else {
        alert(`❌ Automation execution failed: ${data.error}`);
      }
    } catch (error) {
      console.error("❌ Error executing automation:", error);
      alert(`❌ Error executing automation: ${error.message}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Automated Class Booking
              </h1>
              <p className="text-gray-600">Welcome back, {user?.name}</p>
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Tab Navigation */}
          <div className="border-b border-gray-200 mb-6">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab("automations")}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "automations"
                    ? "border-indigo-500 text-indigo-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                Automations ({automations.length})
              </button>
              <button
                onClick={() => setActiveTab("executions")}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === "executions"
                    ? "border-indigo-500 text-indigo-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                Executions ({executions.length})
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          {activeTab === "automations" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">
                  Automations
                </h2>
                <button
                  onClick={() => {
                    setEditingAutomation(null);
                    setShowForm(true);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Create Automation
                </button>
              </div>

              {showForm && (
                <AutomationForm
                  onSave={handleSaveAutomation}
                  onCancel={() => {
                    setShowForm(false);
                    setEditingAutomation(null);
                  }}
                  initialData={editingAutomation}
                />
              )}

              <AutomationList
                automations={automations}
                onEdit={handleEditAutomation}
                onDelete={handleDeleteAutomation}
                onToggle={handleToggleAutomation}
                onExecute={handleExecuteAutomation}
              />
            </div>
          )}

          {activeTab === "executions" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">
                  Execution History
                </h2>
                <button
                  onClick={() => {
                    fetchExecutions();
                  }}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Refresh
                </button>
              </div>

              <ExecutionList
                executions={executions}
                onExecutionDeleted={fetchExecutions}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
