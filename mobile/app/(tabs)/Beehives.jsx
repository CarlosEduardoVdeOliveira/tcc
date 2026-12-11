import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useCallback, useLayoutEffect, useState } from "react";
import { Dimensions, ScrollView, StyleSheet, Text, View } from "react-native";

import { hybridGetBeehives } from "../../api/hybridBeehiveApi.js";
import { offlineGetBeehives } from "../../api/offlineApi.js";
import CardAdd from "../../components/CardAdd.js";
import CardBeehive from "../../components/CardBeehive.js";
import Footer from "../../components/Footer.js";
import Header from "../../components/Header.js";
import { filterBeehivesForProducer, withTimeout } from "../../utils/beehiveList.js";

const { width } = Dimensions.get("window");

function Beehives() {
  const [beehives, setBeehives] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);
  useFocusEffect(
    useCallback(() => {
      async function fetchBeehives() {
        try {
          setLoading(true);

          const userString = await AsyncStorage.getItem("user");
          const token = await AsyncStorage.getItem("user_token");

          if (!userString || !token) {
            navigation.navigate("Login");
            return;
          }

          const userObj = JSON.parse(userString);

          // Exibe WatermelonDB/cache imediatamente para evitar carregamento
          // infinito quando a rede informa conectividade sem alcançar a API.
          let userBeehives = [];
          try {
            const localResponse = await offlineGetBeehives();
            userBeehives = filterBeehivesForProducer(localResponse?.data, userObj.id);
          } catch (localError) {
            console.warn("Falha ao ler colmeias locais:", localError.message);
          }

          if (userBeehives.length === 0) {
            const cachedBeehives = await AsyncStorage.getItem(`beehives_${userObj.id}`);
            if (cachedBeehives) {
              userBeehives = filterBeehivesForProducer(JSON.parse(cachedBeehives), userObj.id);
            }
          }

          setBeehives(userBeehives);
          setLoading(false);

          const response = await withTimeout(
            hybridGetBeehives(),
            8000,
            "A atualização das colmeias demorou muito"
          );

          userBeehives = filterBeehivesForProducer(response?.data, userObj.id);

          await AsyncStorage.setItem(
            `beehives_${userObj.id}`,
            JSON.stringify(userBeehives)
          );

          setBeehives(userBeehives);
        } catch (err) {
          console.error("Erro ao carregar colmeias da API:", err);
          try {
            const userString = await AsyncStorage.getItem("user");
            const userObj = JSON.parse(userString);
            const cachedBeehives = await AsyncStorage.getItem(
              `beehives_${userObj.id}`
            );
            if (cachedBeehives) {
              setBeehives(JSON.parse(cachedBeehives));
            } else {
              setBeehives([]);
            }
          } catch (cacheError) {
            console.error("Erro ao acessar cache de colmeias:", cacheError);
          }
        } finally {
          setLoading(false);
        }
      }

      fetchBeehives();
    }, [navigation])
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <Header
          title="Minha(s) colmeia(s)"
          subtitle="Gerencie suas colmeias de forma eficiente"
        />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Carregando colmeias...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title="Minha(s) colmeia(s)"
        subtitle="Gerencie suas colmeias de forma eficiente"
      />

      {/* Conteúdo principal */}
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {beehives.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>Nenhuma colmeia cadastrada</Text>
            <Text style={styles.emptySubtitle}>
              Comece adicionando sua primeira colmeia para começar a gerenciar
            </Text>
            <CardAdd />
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {beehives.map((beehive) => (
              <View key={beehive.id} style={styles.cardWrapper}>
                <CardBeehive
                  beehive={beehive}
                  latitude={beehive.latitude}
                  longitude={beehive.longitude}
                />
              </View>
            ))}
            <View style={styles.cardWrapper}>
              <CardAdd />
            </View>
          </View>
        )}
      </ScrollView>

      <Footer />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
    color: "#666",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 16,
  },
  cardWrapper: {
    width: (width - 48) / 2, // 2 colunas com gap de 16px
    marginBottom: 16,
  },
});

export default Beehives;
