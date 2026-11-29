import { useState, useEffect } from 'react';

const useCreateModal = () => {
  const [selectedCreateItem, setSelectedCreateItem] = useState();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  useEffect(() => {
    if (selectedCreateItem) setIsCreateOpen(true);
  }, [selectedCreateItem]);

  useEffect(() => {
    if (!isCreateOpen) setSelectedCreateItem();
  }, [isCreateOpen]);
  return { selectedCreateItem, setSelectedCreateItem, isCreateOpen, setIsCreateOpen };
};

export default useCreateModal;