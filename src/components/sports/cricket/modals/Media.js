import React, { useState, useEffect } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
  TextInput, Alert, ActivityIndicator, ScrollView, Image,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import Icon from 'react-native-vector-icons/Feather';
import { createMedia, getMediaByBallId, getMatchFavouriteMediaIds, toggleFavouriteMedia } from "../../../../api/mediaApi";
import { getData } from "../../../../utils/storage";

/**
 * Media modal – 3-step flow:
 *  "gallery" → shows existing ball media with ❤️ favourite toggle + upload button
 *  "source"  → camera / gallery picker
 *  "comment" → optional caption then upload
 */
export default function Media({ ballId, matchId, onClose, onSuccess }) {
  const [comment, setComment] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [step, setStep] = useState("gallery"); // "gallery" | "source" | "comment"

  const [mediaList, setMediaList] = useState([]);
  const [favouriteIds, setFavouriteIds] = useState(new Set());
  const [loadingMedia, setLoadingMedia] = useState(true);
  const [accountId, setAccountId] = useState(null);

  // Load account id once
  useEffect(() => {
    getData("account").then(acc => setAccountId(acc?.id ?? null));
  }, []);

  // Fetch media + favourites whenever modal mounts or ball changes
  useEffect(() => {
    fetchMediaData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ballId, matchId, accountId]);

  const fetchMediaData = async () => {
    setLoadingMedia(true);
    try {
      const [mediaRes, favRes] = await Promise.all([
        getMediaByBallId(ballId),
        accountId ? getMatchFavouriteMediaIds(matchId, accountId) : Promise.resolve([]),
      ]);
      setMediaList(mediaRes || []);
      setFavouriteIds(new Set(favRes || []));
    } catch (err) {
      console.error("Error fetching media data:", err);
    } finally {
      setLoadingMedia(false);
    }
  };

  const handleToggleFavourite = async (mediaId) => {
    if (!accountId) {
      Alert.alert("Login Required", "Please log in to favourite media");
      return;
    }
    // Optimistic update
    setFavouriteIds(prev => {
      const next = new Set(prev);
      if (next.has(mediaId)) next.delete(mediaId);
      else next.add(mediaId);
      return next;
    });
    try {
      await toggleFavouriteMedia(accountId, mediaId, matchId);
    } catch (err) {
      // Revert on error
      setFavouriteIds(prev => {
        const next = new Set(prev);
        if (next.has(mediaId)) next.delete(mediaId);
        else next.add(mediaId);
        return next;
      });
      console.error("Error toggling favourite:", err);
    }
  };

  const uploadFile = async (file, commentText) => {
    setUploading(true);
    try {
      const formDataFile = {
        uri: file.uri,
        type: file.type || 'image/jpeg',
        name: file.fileName || 'upload.jpg',
      };
      await createMedia(matchId, ballId, formDataFile, commentText);
      Alert.alert("Success", "Upload Successful!");
      if (onSuccess) onSuccess();
      // Return to gallery and refresh
      setStep("gallery");
      fetchMediaData();
    } catch (err) {
      console.error("Upload failed:", err);
      Alert.alert("Error", `Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelected = (file) => {
    if (file) {
      setPendingFile(file);
      setStep("comment");
    }
  };

  const openGallery = async () => {
    const result = await launchImageLibrary({ mediaType: 'photo' });
    if (!result.didCancel && result.assets?.length > 0) {
      handleFileSelected(result.assets[0]);
    }
  };

  const openCamera = async () => {
    const result = await launchCamera({ mediaType: 'photo' });
    if (!result.didCancel && result.assets?.length > 0) {
      handleFileSelected(result.assets[0]);
    }
  };

  const handleSubmit = async () => {
    if (pendingFile) await uploadFile(pendingFile, comment);
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={styles.modalCard}>

          {/* ─── Step: Gallery ─── */}
          {step === "gallery" && (
            <>
              <View style={styles.titleRow}>
                <Text style={styles.title}>Ball Media</Text>
                <TouchableOpacity onPress={onClose}>
                  <Icon name="x" size={22} color="#9ca3af" />
                </TouchableOpacity>
              </View>

              {loadingMedia ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="large" color="#dc2626" />
                </View>
              ) : mediaList.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyEmoji}>📷</Text>
                  <Text style={styles.emptyText}>No media uploaded for this ball yet.</Text>
                </View>
              ) : (
                <ScrollView style={styles.gridScroll} showsVerticalScrollIndicator={false}>
                  <View style={styles.grid}>
                    {mediaList.map((media) => {
                      const isFav = favouriteIds.has(media.id);
                      return (
                        <View key={String(media.id)} style={styles.gridItem}>
                          <Image
                            source={{ uri: media.url }}
                            style={styles.gridImage}
                            resizeMode="cover"
                          />
                          <TouchableOpacity
                            style={styles.heartBtn}
                            onPress={() => handleToggleFavourite(media.id)}
                          >
                            <Icon
                              name="heart"
                              size={18}
                              color={isFav ? "#ef4444" : "#d1d5db"}
                            />
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                </ScrollView>
              )}

              <TouchableOpacity style={styles.uploadButton} onPress={() => setStep("source")}>
                <Text style={styles.uploadButtonText}>+ Upload New Media</Text>
              </TouchableOpacity>
            </>
          )}

          {/* ─── Step: Source ─── */}
          {step === "source" && (
            <>
              <Text style={styles.title}>Select Image Source</Text>
              <View style={styles.buttonContainer}>
                <TouchableOpacity style={styles.sourceButton} onPress={openCamera}>
                  <Icon name="camera" size={24} color="#374151" style={styles.icon} />
                  <Text style={styles.sourceButtonText}>Open Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.sourceButton} onPress={openGallery}>
                  <Icon name="image" size={24} color="#374151" style={styles.icon} />
                  <Text style={styles.sourceButtonText}>From Gallery</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity onPress={() => setStep("gallery")} style={styles.backButton}>
                <Text style={styles.backButtonText}>← Back to Gallery</Text>
              </TouchableOpacity>
            </>
          )}

          {/* ─── Step: Comment ─── */}
          {step === "comment" && (
            <>
              <Text style={styles.title}>Add Comment</Text>
              <Text style={styles.fileNameText} numberOfLines={1} ellipsizeMode="middle">
                {pendingFile?.fileName || "Selected Image"}
              </Text>
              <TextInput
                style={styles.textInput}
                multiline
                numberOfLines={3}
                placeholder="Optional comment about this moment..."
                value={comment}
                onChangeText={setComment}
              />
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={uploading}
                style={[styles.uploadButton, uploading && styles.disabledBtn]}
              >
                {uploading
                  ? <ActivityIndicator color="white" />
                  : <Text style={styles.uploadButtonText}>Upload</Text>}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setStep("source")} style={styles.backButton}>
                <Text style={styles.backButtonText}>← Back</Text>
              </TouchableOpacity>
            </>
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    backgroundColor: 'white',
    width: '92%',
    maxWidth: 420,
    borderRadius: 20,
    padding: 24,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 20,
  },
  centerBox: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyBox: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  emptyEmoji: { fontSize: 36, marginBottom: 8 },
  emptyText: { fontSize: 13, color: '#6b7280', textAlign: 'center' },
  gridScroll: { maxHeight: 260, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridItem: {
    width: '47%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  gridImage: { width: '100%', height: 120 },
  heartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 16,
    padding: 6,
    elevation: 3,
  },
  uploadButton: {
    paddingVertical: 14,
    backgroundColor: '#dc2626',
    borderRadius: 12,
    alignItems: 'center',
  },
  uploadButtonText: { color: 'white', fontSize: 15, fontWeight: '700' },
  disabledBtn: { opacity: 0.5 },
  buttonContainer: { gap: 12, marginBottom: 12 },
  sourceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderWidth: 2,
    borderColor: '#f3f4f6',
    borderRadius: 12,
  },
  icon: { marginRight: 12 },
  sourceButtonText: { fontSize: 16, fontWeight: '500', color: '#374151' },
  fileNameText: { fontSize: 12, color: '#9ca3af', textAlign: 'center', marginBottom: 16 },
  textInput: {
    borderWidth: 2,
    borderColor: '#f3f4f6',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#374151',
    textAlignVertical: 'top',
    minHeight: 80,
    marginBottom: 12,
  },
  backButton: { paddingVertical: 10, alignItems: 'center' },
  backButtonText: { fontSize: 14, color: '#9ca3af' },
});
