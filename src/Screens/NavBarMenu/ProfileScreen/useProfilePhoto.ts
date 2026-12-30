import { useState } from 'react';
import { Alert, Platform, ToastAndroid } from 'react-native';
import Config from 'react-native-config';
import ImagePicker from 'react-native-image-crop-picker';
import { useDispatch, useSelector } from 'react-redux';
import { useCameraPermission } from '../../../hooks/useCamera';
import { RootState } from '../../../redux/store';
import { updateUserStore } from '../../../redux/userSlice';
import { useDeleteDocumentMutation, useGetUploadUrlMutation, useUpdateUserMutation } from '../../../service/userApi';

const CROPPER = {
  width: 500,
  height: 500,
  cropping: true,
  cropperCircleOverlay: true,
  compressImageQuality: 0.6,
  mediaType: 'photo' as const,
  cropperStatusBarColor: 'black',
  cropperToolbarColor: 'black',
  cropperToolbarWidgetColor: 'white',
};

const notify = (message: string) =>
  Platform.OS === 'android' ? ToastAndroid.show(message, ToastAndroid.SHORT) : Alert.alert(message);

/** The customer's photo, and taking, choosing or removing one. */
export const useProfilePhoto = () => {
  const user = useSelector((state: RootState) => state.userSlice.user);
  const dispatch = useDispatch();
  const [getUploadUrl] = useGetUploadUrlMutation();
  const [updateUser] = useUpdateUserMutation();
  const [deleteDocument] = useDeleteDocumentMutation();
  const { requestCameraPermission } = useCameraPermission();
  const [saving, setSaving] = useState(false);
  // The picture just picked, shown while it is being saved.
  const [preview, setPreview] = useState<string | null>(null);

  const photo: string | undefined = preview || user?.profile_url || undefined;
  const uri = photo?.startsWith('http')
    ? `${Config.DEV_BACKEND_URL}/api/media/proxy?url=${encodeURIComponent(photo)}`
    : photo;

  const deleteOld = async () => {
    const filename = user?.profile_url?.split('/').pop();
    if (!filename) return;
    // A leftover file on the server shouldn't stop the photo from changing.
    await deleteDocument({ userId: user.id, documentType: filename })
      .unwrap()
      .catch(() => {});
  };

  const saveUrl = async (profile_url: string) => {
    const response = await updateUser({ id: user.id, profile_url }).unwrap();
    if (!response.success) throw new Error('Photo not saved');
    dispatch(updateUserStore({ profile_url: profile_url && response.data.profile_url }));
  };

  const upload = async (image: { path: string; mime?: string }) => {
    const contentType = image.mime || 'image/jpeg';
    setPreview(image.path);
    setSaving(true);
    try {
      await deleteOld();
      const filename = image.path.split('/').pop() || `profile_${Date.now()}`;
      const response = await getUploadUrl({
        userId: user.id,
        documentType: `profile_picture_${filename}`,
        contentType,
      }).unwrap();
      const uploadUrl = response.data.uploadUrl || response.data.data.uploadUrl;
      const body = await (await fetch(image.path)).blob();
      const uploaded = await fetch(uploadUrl, { method: 'PUT', body, headers: { 'Content-Type': contentType } });
      if (!uploaded.ok) throw new Error('Upload failed');
      await saveUrl(uploadUrl.split('?')[0]);
      notify('Photo updated');
    } catch {
      Alert.alert('Photo not saved', 'Check your connection and try again.');
    } finally {
      setPreview(null);
      setSaving(false);
    }
  };

  // Both reject when the customer backs out, which needs no message.
  const choose = () => ImagePicker.openPicker(CROPPER).then(upload, () => {});

  const take = async () => {
    if (await requestCameraPermission()) {
      ImagePicker.openCamera(CROPPER).then(upload, () => {});
    } else {
      Alert.alert('Camera is off', 'Allow camera access in your phone settings to take a photo.');
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await deleteOld();
      await saveUrl('');
      notify('Photo removed');
    } catch {
      Alert.alert('Photo not removed', 'Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return { uri, saving, choose, take, remove };
};
