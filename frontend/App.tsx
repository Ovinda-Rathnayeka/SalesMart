import React, { useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomTabBar, TabKey } from './src/components/BottomTabBar';
import { SplashScreen } from './src/components/SplashScreen';
import { ToastBanner } from './src/components/ToastBanner';
import { AccountScreen } from './src/screens/AccountScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { PersonalDetailsScreen } from './src/screens/PersonalDetailsScreen';
import { CategoriesScreen } from './src/screens/CategoriesScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { InboxScreen } from './src/screens/InboxScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LiveBidScreen } from './src/screens/LiveBidScreen';
import { MessagesListScreen } from './src/screens/MessagesListScreen';
import { MyAdsScreen } from './src/screens/MyAdsScreen';
import { ProductDetailScreen } from './src/screens/ProductDetailScreen';
import { RequestsScreen } from './src/screens/RequestsScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { SellPhoneScreen } from './src/screens/SellPhoneScreen';
import { WishlistScreen } from './src/screens/WishlistScreen';
import { StoreProvider, useStore } from './src/state/StoreContext';
import { COLORS } from './src/theme/tokens';
import { AdStatus, Product, UserAd } from './src/types/store';

type RootStackParamList = {
  MainTabs: undefined;
  ProductDetail: { product: Product };
  Search: undefined;
  SellPhone: { editAd?: UserAd } | undefined;
  Messages: undefined;
  Auth: { initialMode?: 'login' | 'register' } | undefined;
  Account: { openAuth?: boolean } | undefined;
  PersonalDetails: undefined;
  Chat: { conversationId: string };
  Inbox: undefined;
  MyAds: { status: AdStatus };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabsContainer({ navigation }: { navigation: any }) {
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const { openOrCreateChat, currentUser, showToast } = useStore();

  const openProduct = (product: Product) => {
    navigation.navigate('ProductDetail', { product });
  };

  const handleOpenChat = (peerName: string, contextTitle: string) => {
    if (!currentUser) {
      showToast('Please sign in to send messages');
      navigation.navigate('Auth', { initialMode: 'login' });
      return;
    }
    const conversationId = openOrCreateChat(peerName, contextTitle);
    navigation.navigate('Chat', { conversationId });
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle={
          activeTab === 'home' ||
          activeTab === 'live_bid' ||
          activeTab === 'requests'
            ? 'light-content'
            : 'dark-content'
        }
      />

      <View style={styles.content}>
        {activeTab === 'home' && (
          <HomeScreen
            onOpenSearch={() => navigation.navigate('Search')}
            onOpenProduct={openProduct}
            onOpenMessages={() => navigation.navigate('Messages')}
            onOpenLiveBid={() => setActiveTab('live_bid')}
            onOpenExplore={() => setActiveTab('explore')}
            onOpenAccount={() => navigation.navigate('Account')}
          />
        )}
        {activeTab === 'explore' && (
          <CategoriesScreen onOpenProduct={openProduct} />
        )}
        {activeTab === 'live_bid' && <LiveBidScreen />}
        {activeTab === 'requests' && (
          <RequestsScreen
            onOpenChat={handleOpenChat}
            onRequireAuth={() =>
              navigation.navigate('Auth', { initialMode: 'login' })
            }
          />
        )}
      </View>

      <BottomTabBar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onPressSell={() => {
          if (!currentUser) {
            showToast('Please sign in or create an account to post an ad');
            navigation.navigate('Auth', { initialMode: 'login' });
            return;
          }
          navigation.navigate('SellPhone');
        }}
      />
    </View>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <SafeAreaProvider>
      <StoreProvider>
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_right',
            }}>
            <Stack.Screen name="MainTabs" component={MainTabsContainer} />
            <Stack.Screen name="Search">
              {({ navigation }) => (
                <SearchScreen
                  onBack={() => navigation.goBack()}
                  onOpenProduct={product =>
                    navigation.navigate('ProductDetail', { product })
                  }
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="ProductDetail">
              {({ navigation, route }) => {
                const { openOrCreateChat } = useStore();
                return (
                  <ProductDetailScreen
                    product={route.params.product}
                    onBack={() => navigation.goBack()}
                    onSelectProduct={p =>
                      navigation.push('ProductDetail', { product: p })
                    }
                    onOpenChat={(peerName, contextTitle) => {
                      const conversationId = openOrCreateChat(
                        peerName,
                        contextTitle,
                      );
                      navigation.navigate('Chat', { conversationId });
                    }}
                  />
                );
              }}
            </Stack.Screen>
            <Stack.Screen name="Messages">
              {({ navigation }) => (
                <MessagesListScreen
                  onBack={() => navigation.goBack()}
                  onSelectConversation={conversationId =>
                    navigation.navigate('Chat', { conversationId })
                  }
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Inbox">
              {({ navigation }) => (
                <InboxScreen
                  onBack={() => navigation.goBack()}
                  onOpenChat={conversationId =>
                    navigation.navigate('Chat', { conversationId })
                  }
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Chat">
              {({ navigation, route }) => (
                <ChatScreen
                  conversationId={route.params.conversationId}
                  onBack={() => navigation.goBack()}
                  onOpenProduct={productId =>
                    navigation.navigate('ProductDetail', { productId })
                  }
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Auth">
              {({ navigation, route }) => (
                <AuthScreen
                  initialMode={route.params?.initialMode}
                  onBack={() => navigation.goBack()}
                  onSuccess={() => navigation.goBack()}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Account">
              {({ navigation, route }) => (
                <AccountScreen
                  initialOpenAuth={Boolean(route.params?.openAuth)}
                  onOpenAuth={() =>
                    navigation.navigate('Auth', { initialMode: 'login' })
                  }
                  onOpenPersonalDetails={() =>
                    navigation.navigate('PersonalDetails')
                  }
                  onOpenAds={status => navigation.navigate('MyAds', { status })}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="PersonalDetails">
              {({ navigation }) => (
                <PersonalDetailsScreen onBack={() => navigation.goBack()} />
              )}
            </Stack.Screen>
            <Stack.Screen name="MyAds">
              {({ navigation, route }) => (
                <MyAdsScreen
                  initialStatus={route.params.status}
                  onBack={() => navigation.goBack()}
                  onEditAd={ad => navigation.navigate('SellPhone', { editAd: ad })}
                />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="SellPhone"
              options={{ animation: 'slide_from_bottom' }}>
              {({ navigation, route }) => (
                <SellPhoneScreen
                  editAd={route.params?.editAd}
                  onClose={() => navigation.goBack()}
                  onSuccess={() => navigation.goBack()}
                />
              )}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
        {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
        <ToastBanner />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
});
