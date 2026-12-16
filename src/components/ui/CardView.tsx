import React from 'react';
import { Card, CardBody, Checkbox, type Selection } from '@heroui/react';


interface CardViewProps<T extends { id: string }> {
  items: T[];
  renderCard: (item: T) => React.ReactNode;
  selectedKeys: Selection;
  onSelectionChange: (keys: Selection) => void;
  isLoading?: boolean;
  emptyContent?: React.ReactNode;
}

export function CardView<T extends { id: string }>({
  items,
  renderCard,
  selectedKeys,
  onSelectionChange,
  isLoading,
  emptyContent = "No items to display.",
}: CardViewProps<T>) {
  const handleSelectionChange = (item: T, isSelected: boolean) => {
    const newSelection = new Set(selectedKeys === 'all' ? items.map(i => i.id) : selectedKeys);
    if (isSelected) {
      newSelection.add(item.id);
    } else {
      newSelection.delete(item.id);
    }
    onSelectionChange(newSelection);
  };

  if (isLoading) {
    return <div>読み込み中...</div>;
  }

  if (items.length === 0) {
    return <div className="text-center p-4">{emptyContent}</div>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 hd-cards">
      {items.map((item) => (
        <div key={item.id} className="min-w-0">
          <Card shadow="sm">
            <CardBody className="p-4">
              <div className="flex items-start gap-4">
                <Checkbox
                  isSelected={selectedKeys === 'all' || selectedKeys.has(item.id)}
                  onValueChange={(isSelected) => handleSelectionChange(item, isSelected)}
                  aria-label={`選択 ${item.id}`}
                />
                <div className="flex-grow min-w-0 break-words">
                  {renderCard(item)}
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      ))}
    </div>
  );
}