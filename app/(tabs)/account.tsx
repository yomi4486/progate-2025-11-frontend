import { Image } from "expo-image";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { styles } from "../(styles)/account.css";

import ParallaxScrollView from "@/components/parallax-scroll-view";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Fonts } from "@/constants/theme";
import { Database } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter } from "expo-router";

type TimelineItem = Database["public"]["Tables"]["timelines"]["Row"];

export default function AccountScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false); // リフレッシュ状態を管理
  const [profile, setProfile] = useState<{
    name?: string | null;
    bio?: string | null;
    icon_url?: string | null;
    id?: string | null;
  } | null>(null);
  const [posts, setPosts] = useState<TimelineItem[]>([]);
  // 20251122追加: いいねした投稿を管理するstate
  const [likedPosts, setLikedPosts] = useState<TimelineItem[]>([]);

  // データ取得関数
  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) {
        router.replace({ pathname: "/login" });
        return;
      }

      // プロフィールの取得
      const { data: profileData, error: profileError } = await supabase
        .from("users")
        .select("id,name,bio,icon_url")
        .eq("id", user.id)
        .single();
      if (profileError && profileError.code !== "PGRST116") throw profileError;
      setProfile(profileData ?? { id: user.id });

      // 自分の投稿を取得
      const { data: timelineData, error: timelineError } = await supabase
        .from("timelines")
        .select("*")
        .eq("author", user.id)
        .order("created_at", { ascending: false });
      if (timelineError) throw timelineError;

      // いいねした投稿を取得
      const { data: likedData, error: likedError } = await supabase
        .from("likes")
        .select(
          `
        timelines (
          *
        )
      `,
        )
        .eq("user_id", user.id)
        .eq("type", "like")
        .order("created_at", { ascending: false });
      if (likedError) throw likedError;

      const formattedLikedPosts = likedData
        ?.map((item) => item.timelines)
        .filter((t) => t !== null) as unknown as TimelineItem[];

      setPosts((timelineData as unknown as TimelineItem[]) || []);
      setLikedPosts(formattedLikedPosts || []);
    } catch (e: unknown) {
      if (e instanceof Error) {
        console.error("Account load failed", e);
        Alert.alert("エラー", e.message || String(e));
      }
    } finally {
      setLoading(false);
    }
  };

  // リフレッシュ時の処理
  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  };

  useEffect(() => {
    fetchData();
  }, [router]);

  const renderPostList = (items: TimelineItem[], emptyText: string) => {
    if (items.length === 0) {
      return <ThemedText style={{ marginTop: 8 }}>{emptyText}</ThemedText>;
    }
    return items.map((p) => (
      <View
        key={p.id}
        style={{
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderColor: "#eee",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <ThemedText
            type="subtitle"
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{ fontSize: 16, flex: 1, marginRight: 8 }}
          >
            {p.title ?? "No Title"}
          </ThemedText>
          <ThemedText style={{ fontSize: 12, color: "#666" }}>
            {p.created_at
              ? new Date(p.created_at).toLocaleString(undefined, {
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : ""}
          </ThemedText>
        </View>
        {p.attachments && p.attachments.length > 0 && (
          <Image
            source={{ uri: p.attachments[0] }}
            style={{
              width: "100%",
              height: 120,
              borderRadius: 8,
              marginTop: 8,
              marginBottom: 8,
            }}
          />
        )}
        <ThemedText style={{ fontSize: 14, color: "#666", marginTop: 4 }}>
          {p.description}
        </ThemedText>
      </View>
    ));
  };

  // 最新1件を表示し、残りはタップで詳細モーダルを開く
  const [postModalVisible, setPostModalVisible] = useState(false);
  const [selectedPost, setSelectedPost] = useState<TimelineItem | null>(null);

  const openPostModal = (p: TimelineItem) => {
    setSelectedPost(p);
    setPostModalVisible(true);
  };
  const closePostModal = () => {
    setSelectedPost(null);
    setPostModalVisible(false);
  };

  // 残り投稿のトグル表示状態
  const [showMorePosts, setShowMorePosts] = useState(false);
  const [showMoreLikedPosts, setShowMoreLikedPosts] = useState(false);

  return (
    <ScrollView
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
      }
    >
      <ParallaxScrollView
        headerBackgroundColor={{ light: "#D0D0D0", dark: "#353636" }}
        headerImage={
          <IconSymbol
            size={200}
            color="#808080"
            name="person.crop.circle"
            style={styles.headerImage}
          />
        }
      >
        <ThemedView style={styles.titleContainer}>
          <ThemedText type="title" style={{ fontFamily: Fonts.rounded }}>
            アカウント
          </ThemedText>
          <Button title="設定" onPress={() => router.push("/settings")} />
        </ThemedView>

        {loading ? (
          <View style={{ padding: 20 }}>
            <ActivityIndicator size="large" />
          </View>
        ) : (
          <ThemedView style={{ padding: 16, paddingBottom: 40 }}>
            {/* プロフィール情報 */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 24,
              }}
            >
              {profile?.icon_url ? (
                <Image
                  source={{ uri: profile.icon_url }}
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 36,
                    marginRight: 12,
                  }}
                />
              ) : (
                <View
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 36,
                    backgroundColor: "#ddd",
                    marginRight: 12,
                  }}
                />
              )}
              <View style={{ flex: 1 }}>
                <ThemedText type="title">
                  {profile?.name ?? "あなたのアカウント"}
                </ThemedText>
                {profile?.bio ? (
                  <ThemedText style={{ marginTop: 4 }}>
                    {profile.bio}
                  </ThemedText>
                ) : null}
              </View>
            </View>

            {/* 自分の投稿セクション（最新1件のみ表示、残りはタップで詳細） */}
            <View style={{ marginBottom: 24 }}>
              <ThemedText type="subtitle" style={{ marginBottom: 8 }}>
                あなたの投稿
              </ThemedText>
              {posts.length === 0 ? (
                <ThemedText style={{ marginTop: 8 }}>
                  まだ投稿がありません。
                </ThemedText>
              ) : (
                <>
                  {/* 最新2件 */}
                  {posts.slice(0, 2).map((latest) => (
                    <Pressable
                      key={latest.id}
                      onPress={() => openPostModal(latest)}
                      accessibilityRole="button"
                      style={{
                        paddingVertical: 12,
                        borderBottomWidth: 1,
                        borderColor: "#eee",
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <ThemedText
                          type="subtitle"
                          numberOfLines={1}
                          ellipsizeMode="tail"
                          style={{ fontSize: 16, flex: 1, marginRight: 8 }}
                        >
                          {latest.title ?? "No Title"}
                        </ThemedText>
                        <ThemedText style={{ fontSize: 12, color: "#666" }}>
                          {latest.created_at
                            ? new Date(latest.created_at).toLocaleString(
                                undefined,
                                {
                                  year: "numeric",
                                  month: "2-digit",
                                  day: "2-digit",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )
                            : ""}
                        </ThemedText>
                      </View>
                      {latest.attachments && latest.attachments.length > 0 && (
                        <Image
                          source={{ uri: latest.attachments[0] }}
                          style={{
                            width: "100%",
                            height: 120,
                            borderRadius: 8,
                            marginTop: 8,
                            marginBottom: 8,
                          }}
                        />
                      )}
                      <ThemedText
                        style={{ fontSize: 14, color: "#666", marginTop: 4 }}
                      >
                        {latest.description}
                      </ThemedText>
                    </Pressable>
                  ))}

                  {/* 残りの投稿は最初は「…」のみ表示し、タップで展開 */}
                  {posts.length > 1 && (
                    <View style={{ marginTop: 8 }}>
                      {!showMorePosts ? (
                        <Pressable
                          onPress={() => setShowMorePosts((s) => !s)}
                          style={{
                            paddingVertical: 12,
                            alignItems: "flex-end",
                          }}
                        >
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              justifyContent: "flex-end",
                            }}
                          >
                            <ThemedText
                              style={{
                                fontSize: 14,
                                color: "#666",
                                marginRight: 6,
                              }}
                            >
                              さらに表示
                            </ThemedText>
                            <MaterialIcons
                              name="keyboard-arrow-down"
                              size={20}
                              color="#666"
                            />
                          </View>
                        </Pressable>
                      ) : (
                        <>
                          <Pressable
                            onPress={() => setShowMorePosts(false)}
                            style={{
                              paddingVertical: 8,
                              alignItems: "flex-end",
                            }}
                          >
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "flex-end",
                              }}
                            >
                              <ThemedText
                                style={{
                                  fontSize: 14,
                                  color: "#666",
                                  marginRight: 6,
                                }}
                              >
                                閉じる
                              </ThemedText>
                              <MaterialIcons
                                name="keyboard-arrow-up"
                                size={18}
                                color="#666"
                              />
                            </View>
                          </Pressable>
                          {posts.slice(2).map((p) => (
                            <Pressable
                              key={p.id}
                              onPress={() => openPostModal(p)}
                              style={{
                                paddingVertical: 12,
                                borderBottomWidth: 1,
                                borderColor: "#f0f0f0",
                              }}
                            >
                              <View
                                style={{
                                  flexDirection: "row",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                }}
                              >
                                <ThemedText
                                  numberOfLines={1}
                                  ellipsizeMode="tail"
                                  style={{
                                    fontSize: 15,
                                    flex: 1,
                                    marginRight: 8,
                                  }}
                                >
                                  {p.title ?? "No Title"}
                                </ThemedText>
                                <ThemedText
                                  style={{ fontSize: 12, color: "#666" }}
                                >
                                  {p.created_at
                                    ? new Date(p.created_at).toLocaleString(
                                        undefined,
                                        {
                                          year: "numeric",
                                          month: "2-digit",
                                          day: "2-digit",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        },
                                      )
                                    : ""}
                                </ThemedText>
                              </View>
                              {p.attachments && p.attachments.length > 0 && (
                                <Image
                                  source={{ uri: p.attachments[0] }}
                                  style={{
                                    width: "100%",
                                    height: 90,
                                    borderRadius: 6,
                                    marginTop: 8,
                                  }}
                                />
                              )}
                            </Pressable>
                          ))}
                        </>
                      )}
                    </View>
                  )}
                </>
              )}
            </View>

            {/* いいねした投稿セクション（最新1件のみ表示、残りはタップで詳細） */}
            <View>
              <ThemedText type="subtitle" style={{ marginBottom: 8 }}>
                いいねした投稿
              </ThemedText>
              {likedPosts.length === 0 ? (
                <ThemedText style={{ marginTop: 8 }}>
                  まだ「いいね」した投稿はありません。
                </ThemedText>
              ) : (
                <>
                  {/* 最新2件 */}
                  {likedPosts.slice(0, 2).map((latest) => (
                    <Pressable
                      key={latest.id}
                      onPress={() => openPostModal(latest)}
                      accessibilityRole="button"
                      style={{
                        paddingVertical: 12,
                        borderBottomWidth: 1,
                        borderColor: "#eee",
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <ThemedText
                          type="subtitle"
                          numberOfLines={1}
                          ellipsizeMode="tail"
                          style={{ fontSize: 16, flex: 1, marginRight: 8 }}
                        >
                          {latest.title ?? "No Title"}
                        </ThemedText>
                        <ThemedText style={{ fontSize: 12, color: "#666" }}>
                          {latest.created_at
                            ? new Date(latest.created_at).toLocaleString(
                                undefined,
                                {
                                  year: "numeric",
                                  month: "2-digit",
                                  day: "2-digit",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )
                            : ""}
                        </ThemedText>
                      </View>
                      {latest.attachments && latest.attachments.length > 0 && (
                        <Image
                          source={{ uri: latest.attachments[0] }}
                          style={{
                            width: "100%",
                            height: 120,
                            borderRadius: 8,
                            marginTop: 8,
                            marginBottom: 8,
                          }}
                        />
                      )}
                      <ThemedText
                        style={{ fontSize: 14, color: "#666", marginTop: 4 }}
                      >
                        {latest.description}
                      </ThemedText>
                    </Pressable>
                  ))}

                  {/* 残りの投稿（タイトルのみの行をタップで詳細モーダルを開く） */}
                  {likedPosts.length > 1 && (
                    <View style={{ marginTop: 8 }}>
                      {!showMoreLikedPosts ? (
                        <Pressable
                          onPress={() => setShowMoreLikedPosts((s) => !s)}
                          style={{
                            paddingVertical: 12,
                            alignItems: "flex-end",
                          }}
                        >
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              justifyContent: "flex-end",
                            }}
                          >
                            <ThemedText
                              style={{
                                fontSize: 14,
                                color: "#666",
                                marginRight: 6,
                              }}
                            >
                              さらに表示
                            </ThemedText>
                            <MaterialIcons
                              name="keyboard-arrow-down"
                              size={20}
                              color="#666"
                            />
                          </View>
                        </Pressable>
                      ) : (
                        <>
                          <Pressable
                            onPress={() => setShowMoreLikedPosts(false)}
                            style={{
                              paddingVertical: 8,
                              alignItems: "flex-end",
                            }}
                          >
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "flex-end",
                              }}
                            >
                              <ThemedText
                                style={{
                                  fontSize: 14,
                                  color: "#666",
                                  marginRight: 6,
                                }}
                              >
                                閉じる
                              </ThemedText>
                              <MaterialIcons
                                name="keyboard-arrow-up"
                                size={18}
                                color="#666"
                              />
                            </View>
                          </Pressable>
                          {likedPosts.slice(2).map((p) => (
                            <Pressable
                              key={p.id}
                              onPress={() => openPostModal(p)}
                              style={{
                                paddingVertical: 12,
                                borderBottomWidth: 1,
                                borderColor: "#f0f0f0",
                              }}
                            >
                              <View
                                style={{
                                  flexDirection: "row",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                }}
                              >
                                <ThemedText
                                  numberOfLines={1}
                                  ellipsizeMode="tail"
                                  style={{
                                    fontSize: 15,
                                    flex: 1,
                                    marginRight: 8,
                                  }}
                                >
                                  {p.title ?? "No Title"}
                                </ThemedText>
                                <ThemedText
                                  style={{ fontSize: 12, color: "#666" }}
                                >
                                  {p.created_at
                                    ? new Date(p.created_at).toLocaleString(
                                        undefined,
                                        {
                                          year: "numeric",
                                          month: "2-digit",
                                          day: "2-digit",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        },
                                      )
                                    : ""}
                                </ThemedText>
                              </View>
                              {p.attachments && p.attachments.length > 0 && (
                                <Image
                                  source={{ uri: p.attachments[0] }}
                                  style={{
                                    width: "100%",
                                    height: 90,
                                    borderRadius: 6,
                                    marginTop: 8,
                                  }}
                                />
                              )}
                            </Pressable>
                          ))}
                        </>
                      )}
                    </View>
                  )}
                </>
              )}
            </View>
          </ThemedView>
        )}
      </ParallaxScrollView>

      {/* 投稿詳細モーダル */}
      <Modal
        visible={postModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closePostModal}
      >
        <ThemedView
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            padding: 16,
          }}
        >
          <ThemedView
            style={{
              width: "100%",
              maxHeight: "90%",
              borderRadius: 8,
              padding: 16,
              backgroundColor: "#fff",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <ThemedText type="title">
                {selectedPost?.title ?? "投稿"}
              </ThemedText>
              <Pressable onPress={closePostModal} accessibilityRole="button">
                <MaterialIcons name="close" size={24} color="#333" />
              </Pressable>
            </View>
            <ScrollView>
              <View>
                {selectedPost?.attachments &&
                  selectedPost.attachments.length > 0 && (
                    // show first attachment if exists, use contain so full image is visible in modal
                    <Image
                      source={{ uri: selectedPost.attachments[0] }}
                      contentFit="contain"
                      style={{
                        width: "100%",
                        height: 400,
                        borderRadius: 8,
                        marginBottom: 12,
                      }}
                    />
                  )}
                <ThemedText style={{ marginBottom: 8 }}>
                  {selectedPost?.description ?? ""}
                </ThemedText>
                <ThemedText style={{ fontSize: 12, color: "#666" }}>
                  {selectedPost?.created_at
                    ? new Date(selectedPost.created_at).toLocaleString(
                        undefined,
                        {
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )
                    : ""}
                </ThemedText>
              </View>
            </ScrollView>
          </ThemedView>
        </ThemedView>
      </Modal>
    </ScrollView>
  );
}
