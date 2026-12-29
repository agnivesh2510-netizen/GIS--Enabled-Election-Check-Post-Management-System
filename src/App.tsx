import React from 'react';
import { MotionConfig } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppShell } from './components/layout/AppShell';
import { ToastHost } from './components/ui/GlassPrimitives';
import { DashboardScreen } from './components/screens/DashboardScreen';
import { GisMapScreen } from './components/screens/GisMapScreen';
import { CheckPostsScreen } from './components/screens/CheckPostsScreen';
import { InspectionsScreen } from './components/screens/InspectionsScreen';
import {
  DriversScreen,
  PassengersScreen,
  VehiclesScreen,
} from './components/screens/EntitiesScreen';
import { DocumentsScreen } from './components/screens/DocumentsScreen';
import { CashRecordsScreen, GoodsRecordsScreen } from './components/screens/FindingsScreen';
import {
  IncidentsScreen,
  ViolationsScreen,
} from './components/screens/ViolationsIncidentsScreen';
import {
  AnalyticsScreen,
  LiveMonitoringScreen,
  NotificationsScreen,
} from './components/screens/MonitoringAnalyticsScreen';
import {
  AuditLogsScreen,
  ProfileScreen,
  RolesScreen,
  SettingsScreen,
  UsersScreen,
} from './components/screens/AdminScreen';

const WorkspaceRouter: React.FC = () => {
  const { currentUser, activeRoute } = useApp();

  if (!currentUser) {
    return <AuthScreen />;
  }

  const renderScreen = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardScreen />;
      case 'gis-map':
        return <GisMapScreen />;
      case 'check-posts':
        return <CheckPostsScreen />;
      case 'inspections':
        return <InspectionsScreen />;
      case 'vehicles':
        return <VehiclesScreen />;
      case 'drivers':
        return <DriversScreen />;
      case 'passengers':
        return <PassengersScreen />;
      case 'documents':
        return <DocumentsScreen />;
      case 'cash-records':
        return <CashRecordsScreen />;
      case 'goods-records':
        return <GoodsRecordsScreen />;
      case 'violations':
        return <ViolationsScreen />;
      case 'incidents':
        return <IncidentsScreen />;
      case 'live-monitoring':
        return <LiveMonitoringScreen />;
      case 'analytics':
        return <AnalyticsScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'users':
        return <UsersScreen />;
      case 'roles':
        return <RolesScreen />;
      case 'audit-logs':
        return <AuditLogsScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'profile':
        return <ProfileScreen />;
      default:
        return <DashboardScreen />;
    }
  };

  return <AppShell>{renderScreen()}</AppShell>;
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <WorkspaceRouter />
        <ToastHost />
      </AppProvider>
    </MotionConfig>
  );
}
